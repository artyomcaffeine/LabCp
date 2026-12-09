import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

/* Astro bundles any stylesheet a script imports, even dynamically, into the CSS of every page that has the script:
   MapLibre's 70 kB ended up on every Markdown page. lib/map.ts must load it by URL, only with the map. */
describe('MapLibre stylesheet', () => {
  test('is loaded by URL, not imported', () => {
    const source = readFileSync('src/lib/map.ts', 'utf8');

    expect(source).not.toMatch(/import\s*\(?\s*['"][^'"]+\.css['"]/);
    expect(source).toMatch(/from 'maplibre-gl\/dist\/maplibre-gl\.css\?url'/);
  });
});
