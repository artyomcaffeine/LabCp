import { describe, expect, test } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import Base from '../src/layouts/Base.astro';

/* The hreflang links of a page in `lang`, built for the final site. Ej.: { es: 'https://example.org/es/', … } */
async function hreflangs(lang: string) {
  const container = await AstroContainer.create({ astroConfig: { site: 'https://example.org' } });
  const html = await container.renderToString(Base, { props: { lang, title: 't', description: 'd' } });

  return Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map(([, l, href]) => [l, href]));
}

describe('hreflang', () => {
  /* Draft translations are noindex: an hreflang pointing at them is an error for search engines. */
  test('leaves out draft languages', async () => {
    expect(Object.keys(await hreflangs('es')).sort()).toEqual(['en', 'es', 'x-default']);
  });

  test('sends unlisted languages to the root, which picks one', async () => {
    expect((await hreflangs('es'))['x-default']).toBe('https://example.org/');
  });

  test('is not on a draft page', async () => {
    expect(await hreflangs('de')).toEqual({});
  });
});
