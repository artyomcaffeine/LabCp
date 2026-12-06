import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import Footer from '../src/components/Footer.astro';
import Home from '../src/pages/[lang]/index.astro';

/* Photos are CC BY, CC BY-SA or public domain: each needs its author and licence next to it. */
const PAGES = 'src/content/pages';

/* Known gaps: photos whose source is still unknown. Remove an entry once its credit is added. */
const UNCREDITED = ['capybara-egret.jpg', 'lightning-stilt-house-pink.jpg'];

/* A credit line, as the Markdown pages write it under a photo:
     *[Author · Wikimedia Commons · CC BY-SA 4.0](https://commons.wikimedia.org/…)* */
const CREDIT_LINE = /^\*\[[^\]]+ · [^\]]+\]\(https:\/\/[^)]+\)\*$/;
const IMAGE_LINE = /^!\[[^\]]*\]\(([^)]+)\)$/;

/* A page component has no props (`never`), which renderToString's type rejects. */
type Component = Parameters<AstroContainer['renderToString']>[0];

const files = readdirSync(PAGES, { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.md'))
  .map((f) => ({ file: f, text: readFileSync(join(PAGES, f), 'utf8') }));

/* Each Markdown image, with the line right under it. */
const images = files.flatMap(({ file, text }) => {
  const lines = text.split('\n');

  return lines.flatMap((line, i) => {
    const src = IMAGE_LINE.exec(line)?.[1];
    if (!src) {
      return [];
    }

    return [{ file, name: src.split('/').pop()!, next: lines[i + 1] ?? '' }];
  });
});

describe('Markdown photos', () => {
  test.each(images.filter((i) => !UNCREDITED.includes(i.name)))('$file: $name has a credit line', ({ next }) => {
    expect(next).toMatch(CREDIT_LINE);
  });

  /* Keeps the known gaps honest: once a photo gets its credit, its entry must go. */
  test.each(images.filter((i) => UNCREDITED.includes(i.name)))('$file: $name is still a known gap', ({ next }) => {
    expect(next).not.toMatch(CREDIT_LINE);
  });

  test.each(files.filter((f) => /^photo:/m.test(f.text)))('$file: banner photo has photoCredit', ({ text }) => {
    expect(text).toMatch(/^photoCredit:/m);
  });
});

describe('site photos', () => {
  test('the home welcome photo has a credit', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Home as unknown as Component, { params: { lang: 'es' } });
    const welcome = /<figure class="welcome-photo[^"]*">[\s\S]*?<\/figure>/.exec(html)?.[0] ?? '';

    expect(welcome).toContain('<figcaption');
  });

  /* The site has no single licence: each photo carries its own. */
  test('the footer does not present one photo licence as the site licence', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Footer, { props: { lang: 'es' } });

    expect(html).not.toContain('creativecommons.org');
  });
});
