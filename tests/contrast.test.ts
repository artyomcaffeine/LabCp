import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { GROUPS } from '../src/lib/groups';

/* Text colours against every background they sit on, in light and dark mode: WCAG AA asks 4.5:1 for normal text.
   Borders and decoration are not text tokens, and are not checked here. */
const AA = 4.5;

/* WCAG 1.4.11: focus rings need 3:1 against what they sit on. */
const NON_TEXT = 3;

const css = readFileSync('src/styles/tokens.css', 'utf8');

/* The custom properties declared in the first block that starts with `selector`. Ej.: { ink: '#0b1b45', … } */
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
const TEXT = ['text', 'text-body', 'text-muted', 'text-meta', 'text-index', 'accent-text', 'link', 'warning'];

/* Each menu group has its own colour, the same in both modes: text and focus rings on it use --on-<group>. */
const ON_GROUP = GROUPS.map((group) => ({ text: `on-${group}`, bg: group }));

/* Buttons and calls to action. */
const ACTIONS = [{ text: 'on-action', bg: 'action' }, { text: 'on-action', bg: 'action-hover' }, { text: 'ink', bg: 'sun' }];

const pairs = (texts: string[], backgrounds: string[]) => texts.flatMap((text) => backgrounds.map((bg) => ({ text, bg })));

describe.each([['light', light], ['dark', dark]] as const)('%s mode', (_, tokens) => {
  test.each([...pairs(TEXT, SURFACES), ...ON_GROUP, ...ACTIONS])('--$text on --$bg reaches 4.5:1', ({ text, bg }) => {
    expect(ratio(colour(tokens, text), colour(tokens, bg))).toBeGreaterThanOrEqual(AA);
  });

  test.each(pairs(['focus'], SURFACES))('--$text ring on --$bg reaches 3:1', ({ text, bg }) => {
    expect(ratio(colour(tokens, text), colour(tokens, bg))).toBeGreaterThanOrEqual(NON_TEXT);
  });
});

/* site.css loads after bundle.css: a `.ct-note { color }` there overrode `.ct-note-warning`, and the draft and
   offline notices showed in grey instead of the warning colour. */
test('site.css leaves the colour of notes to bundle.css', () => {
  const site = readFileSync('src/styles/site.css', 'utf8');

  expect(site).not.toMatch(/(^|[,}\s])\.ct-note\s*\{[^}]*\bcolor:/);
});

/* Opacity dims text below the contrast its token promises. Allowed only where nothing is meant to be read:
   disabled buttons, decoration and animations. */
const DIM_ALLOWED = /:disabled|halo|dot-ring|data-hidden|^(from|to)$/;

test.each(['bundle.css', 'site.css'])('%s dims no text with opacity', (file) => {
  const source = readFileSync(`src/styles/${file}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const dimmed = [...source.matchAll(/([^{}]+)\{[^{}]*\bopacity:\s*(0?\.\d+|0)\b[^{}]*\}/g)].map(([, selector]) => selector!.trim());

  expect(dimmed.filter((s) => !DIM_ALLOWED.test(s))).toEqual([]);
});
