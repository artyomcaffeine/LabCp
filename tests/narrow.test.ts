import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

/* A long German word in a place card ("Verantwortungsvoll") once widened the whole page at 320 px.
   Safari before 17 only reads the prefixed property, so both must stay. */
describe('place card heading', () => {
  test('breaks long words', () => {
    const css = readFileSync('src/styles/site.css', 'utf8');
    const rule = css.match(/\.ct-place h3\s*\{[^}]*hyphens[^}]*\}/)?.[0] ?? '';

    expect(rule).toMatch(/-webkit-hyphens:\s*auto/);
    expect(rule).toMatch(/[^-]hyphens:\s*auto/);
    expect(rule).toMatch(/overflow-wrap:\s*anywhere/);
  });
});
