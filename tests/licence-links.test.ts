import { describe, expect, test } from 'vitest';
import { markdownToHtml } from 'satteri';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import PhotoCredit from '../src/components/PhotoCredit.astro';
import { licenceLinks } from '../src/lib/licence-links';

/* CC BY and CC BY-SA ask for a link to the licence, not just its name. */
const DEED = 'https://creativecommons.org/licenses/by-sa/2.0/';

async function render(md: string) {
  const { html } = await markdownToHtml(md, { hastPlugins: [licenceLinks] });
  return html.trim();
}

describe('licenceLinks', () => {
  test('links a Markdown credit to its licence deed', async () => {
    const html = await render('![a](a.jpg)\n*[Ann · Wikimedia Commons · CC BY-SA 2.0](https://c.org/a)*\n');

    expect(html).toContain(
      '<em><a href="https://c.org/a">Ann · Wikimedia Commons</a> · <a href="' + DEED + '">CC BY-SA 2.0</a></em>',
    );
  });

  test('leaves public domain credits as they are', async () => {
    const html = await render('*[Ann · Wikimedia Commons · Public domain](https://c.org/a)*\n');

    expect(html).toContain('<em><a href="https://c.org/a">Ann · Wikimedia Commons · Public domain</a></em>');
  });

  test('leaves other emphasis as it is', async () => {
    const html = await render('*[CC BY-SA 2.0](https://c.org/a)* and *plain · CC BY 3.0*\n');

    expect(html).toContain('<em><a href="https://c.org/a">CC BY-SA 2.0</a></em> and <em>plain · CC BY 3.0</em>');
  });
});

describe('PhotoCredit', () => {
  test('links its licence deed', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(PhotoCredit, {
      props: { credit: { text: 'Ann · Wikimedia Commons · CC BY-SA 2.0', url: 'https://c.org/a' } },
    });

    expect(html).toMatch(new RegExp(`<a href="${DEED}"[^>]*>.*CC BY-SA 2.0`));
    expect(html).toMatch(/<a href="https:\/\/c\.org\/a"[^>]*>(?:(?!<\/a>).)*Wikimedia Commons(?:(?!<\/a>).)*<\/a>/);
  });
});
