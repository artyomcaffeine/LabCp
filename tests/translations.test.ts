import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { assertTranslated, type Page } from '../src/lib/pages';

const PAGES = 'src/content/pages';

/* A page entry as the content collection gives it: id '<lang>/<slug>' and its key. */
const page = (id: string, key: string) => ({ id, data: { key } }) as unknown as Page;

/* The same page in all five languages. */
const everywhere = (key: string, slug = key) => ['es', 'en', 'de', 'fr', 'it'].map((lang) => page(`${lang}/${slug}`, key));

/* The gaps assertTranslated reports, one per line after its heading, or [] when it passes. */
function translationGaps(pages: Page[]) {
  try {
    assertTranslated(pages);
    return [];
  } catch (err) {
    return (err as Error).message.split('\n').slice(1);
  }
}

describe('assertTranslated', () => {
  test('is empty when every key is in every language once', () => {
    expect(translationGaps([...everywhere('lightning'), ...everywhere('history')])).toEqual([]);
  });

  test('reports a key missing from a language', () => {
    const pages = everywhere('lightning').filter((p) => !p.id.startsWith('de/'));

    expect(translationGaps(pages)).toEqual(['de: falta "lightning"']);
  });

  test('reports a key used twice in a language', () => {
    const pages = [...everywhere('lightning'), page('en/lightning-2', 'lightning')];

    expect(translationGaps(pages)).toEqual(['en: "lightning" está en en/lightning, en/lightning-2']);
  });

  test('names every gap in its error', () => {
    const pages = everywhere('lightning').filter((p) => !p.id.startsWith('it/'));

    expect(() => assertTranslated(pages)).toThrow('Traducciones incompletas:\nit: falta "lightning"');
  });
});

/* The real pages, read from disk: the collection itself is not loaded in tests. */
test('src/content/pages has no gaps', () => {
  const pages = readdirSync(PAGES, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.md'))
    .map((f) => page(f.replace(/\.md$/, ''), /^key: (.+)$/m.exec(readFileSync(join(PAGES, f), 'utf8'))![1]));

  expect(translationGaps(pages)).toEqual([]);
});
