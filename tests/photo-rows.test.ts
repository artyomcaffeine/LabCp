import { describe, expect, test } from 'vitest';
import { markdownToHtml } from 'satteri';
import { photoRows } from '../src/lib/photo-rows';

/* Markdown → HTML through the same plugin the site uses, whitespace between tags removed.
   Awaited: Sätteri's types allow a Promise when a plugin's type is not narrowed to sync. */
async function render(md: string) {
  const { html } = await markdownToHtml(md, { hastPlugins: [photoRows] });
  return html.replace(/>\s+</g, '><').trim();
}

describe('photoRows', () => {
  test('puts a photo beside the text of its h3 section', async () => {
    const html = await render('### Title\n\nText.\n\n![a](a.jpg)\n');

    expect(html).toBe(
      '<div class="photo-row photo-right"><div class="photo-row-text"><h3>Title</h3><p>Text.</p></div>'
      + '<p><img src="a.jpg" alt="a"></p></div>',
    );
  });

  test('alternates sides', async () => {
    const html = await render('### One\n\nA.\n\n![a](a.jpg)\n\n### Two\n\nB.\n\n![b](b.jpg)\n');

    expect(html).toContain('photo-row photo-right');
    expect(html).toContain('photo-row photo-left');
    expect(html.indexOf('photo-right')).toBeLessThan(html.indexOf('photo-left'));
  });

  test('keeps the h2 outside the row', async () => {
    const html = await render('## Section\n\nText.\n\n![a](a.jpg)\n');

    expect(html.startsWith('<h2>Section</h2><div class="photo-row photo-right">')).toBe(true);
  });

  test('leaves a photo without text before it alone', async () => {
    const html = await render('## Section\n\n![a](a.jpg)\n');

    expect(html).toBe('<h2>Section</h2><p><img src="a.jpg" alt="a"></p>');
  });

  test('does not pull a previous row into the next one', async () => {
    const html = await render('### One\n\nA.\n\n![a](a.jpg)\n\n![b](b.jpg)\n');

    expect(html.match(/class="photo-row /g)).toHaveLength(1);
    expect(html.endsWith('<p><img src="b.jpg" alt="b"></p>')).toBe(true);
  });
});
