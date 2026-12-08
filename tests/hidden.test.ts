import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

/* Elements start hidden until their script is ready (e.g. the map's locate button).
   A class that sets display, like .ct-button { display: inline-flex }, would beat the
   browser's own [hidden] rule and show a button that does nothing yet. */
describe('hidden attribute', () => {
  test('wins over any display rule', () => {
    const css = readFileSync('src/styles/site.css', 'utf8');

    expect(css).toMatch(/(^|[\s,}])\[hidden\]\s*\{[^}]*display:\s*none\s*!important/);
  });
});
