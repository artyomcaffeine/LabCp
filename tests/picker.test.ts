import { expect, test } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import Picker from '../src/pages/index.astro';

/* A page component has no props (`never`), which renderToString's type rejects. */
type Component = Parameters<AstroContainer['renderToString']>[0];

/* Screen readers jump between headings: the root language picker had none. Its "C." mark is the heading,
   read out as the site's name. */
test('has one heading, named Catatumbo', async () => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(Picker as unknown as Component);
  const headings = html.match(/<h1[\s>][\s\S]*?<\/h1>/g) ?? [];

  expect(headings).toHaveLength(1);
  expect(headings[0]!.replace(/<span aria-hidden="true">[^<]*<\/span>/g, '').replace(/<[^>]+>/g, '').trim()).toBe('Catatumbo');
});
