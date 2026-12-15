import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

/* Text colours against every background they sit on, in light and dark mode: WCAG AA asks 4.5:1 for normal text.
   Logos (.ct-brand-mark) and borders use --rust, not text tokens, and are not checked here. */
const AA = 4.5;

/* WCAG 1.4.11: focus rings need 3:1 against what they sit on. */
const NON_TEXT = 3;

const css = readFileSync('src/styles/tokens.css', 'utf8');

/* The custom properties declared in the first block that starts with `selector`. Ej.: { paper: '#e9e4d4', … } */
function block(selector: string) {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]));
}

const light = block(':root');
const night = block('[data-theme="night"]');
const dark = { ...light, ...night };

/* Dark mode is written twice in tokens.css: for night bands, and for the system setting. The checks below read the
   first copy; the second must not drift from it. */
test('system dark mode uses the night band colours', () => {
  expect(block(':root:not([data-theme="paper"])')).toEqual(night);
});

/* A token's colour, following var(--…) chains. */
function colour(tokens: Record<string, string>, name: string): string {
  const value = tokens[name]!;
  const ref = /^var\(--([\w-]+)\)$/.exec(value)?.[1];
  return ref ? colour(tokens, ref) : value;
}

/* Relative luminance and contrast ratio, as WCAG 2 defines them. */
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function ratio(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

const SURFACES = ['surface', 'surface-sunk', 'surface-panel'];
const TEXT = ['text', 'text-body', 'text-muted', 'text-meta', 'text-index', 'rust-text', 'link', 'warning'];

/* Place cards show a photo under a dark veil, in both modes. Worst case: the veil's lighter end over a white patch
   of the photo. Ej.: rgba(14, 30, 34, .72) over #ffffff → #4e5c5f. */
const PLACES = ['place-worst'];
const PLACE_TEXT = ['place-text', 'place-muted', 'place-link', 'place-type', 'place-number'];
const WHITE = 255;

function overWhite(rgba: string) {
  const [r, g, b, a] = /rgba\(([^)]+)\)/.exec(rgba)![1]!.split(',').map(Number);
  const hex = [r, g, b].map((c) => Math.round(WHITE * (1 - a!) + c! * a!).toString(16).padStart(2, '0'));
  return `#${hex.join('')}`;
}

light['place-worst'] = overWhite(light['place-veil-top']!);
dark['place-worst'] = light['place-worst'];

const pairs = (texts: string[], backgrounds: string[]) => texts.flatMap((text) => backgrounds.map((bg) => ({ text, bg })));

describe.each([['light', light], ['dark', dark]] as const)('%s mode', (_, tokens) => {
  test.each([...pairs(TEXT, SURFACES), ...pairs(PLACE_TEXT, PLACES)])('--$text on --$bg reaches 4.5:1', ({ text, bg }) => {
    expect(ratio(colour(tokens, text), colour(tokens, bg))).toBeGreaterThanOrEqual(AA);
  });

  test.each([...pairs(['focus'], SURFACES), ...pairs(['place-focus'], PLACES)])('--$text ring on --$bg reaches 3:1', ({ text, bg }) => {
    expect(ratio(colour(tokens, text), colour(tokens, bg))).toBeGreaterThanOrEqual(NON_TEXT);
  });
});

/* site.css loads after bundle.css: a `.ct-note { color }` there overrode `.ct-note-warning`, and the draft and
   offline notices showed in grey instead of the warning colour. */
test('site.css leaves the colour of notes to bundle.css', () => {
  const site = readFileSync('src/styles/site.css', 'utf8');

  expect(site).not.toMatch(/(^|[,}\s])\.ct-note\s*\{[^}]*\bcolor:/);
});
