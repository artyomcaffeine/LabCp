import { expect, test } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import NotFound from '../src/pages/404.astro';

/* A page component has no props (`never`), which renderToString's type rejects. */
type Component = Parameters<AstroContainer['renderToString']>[0];

/* The 404 page can't know the visitor's language: it says so in all five and links each home. */
const HOMES = { es: 'Página no encontrada', en: 'Page not found', de: 'Seite nicht gefunden', fr: 'Page introuvable', it: 'Pagina non trovata' };

test('links every home with its own message', async () => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(NotFound as unknown as Component);

  for (const [lang, message] of Object.entries(HOMES)) {
    expect(html).toContain(`href="/${lang}/"`);
    expect(html).toContain(message);
  }
});

test('is kept out of search engines', async () => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(NotFound as unknown as Component);

  expect(html).toContain('<meta name="robots" content="noindex">');
});

/* "404" alone does not tell a screen reader user what happened: the heading says it in words. */
test('names the error in its heading', async () => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(NotFound as unknown as Component);
  const heading = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '';

  expect(heading).toContain(HOMES.es);
});
