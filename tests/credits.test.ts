import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import Footer from '../src/components/Footer.astro';
import Home from '../src/pages/[lang]/index.astro';
import * as credits from '../src/lib/credits';
import type { Credit } from '../src/lib/credits';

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

/* A Commons user page exists only if its owner wrote one: User:Fernando_Flores never did, and the credit led to
   a 404. A credit links the photo's file page or a category of the author's photos. */
const USER_PAGE = /commons\.wikimedia\.org\/wiki\/User:/;

/* A category of 500+ photos does not say which one is credited: a credit links the photo's own file page. */
const CATEGORY = /commons\.wikimedia\.org\/wiki\/Category:/;

/* The credits lib/credits.ts shares with the site's components. */
const shared = Object.values(credits).filter((v): v is Credit => typeof v === 'object' && 'url' in v);

describe('credit links', () => {
  test.each(shared)('shared credit $url links neither a user page nor a category', ({ url }) => {
    expect(url).not.toMatch(USER_PAGE);
    expect(url).not.toMatch(CATEGORY);
  });

  test.each(files)('$file: no credit links a category', ({ text }) => {
    expect(text).not.toMatch(CATEGORY);
  });

  test.each(files)('$file: no credit links a user page', ({ text }) => {
    expect(text).not.toMatch(USER_PAGE);
  });
});

describe('site photos', () => {
  test('every home welcome photo has a credit', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Home as unknown as Component, { params: { lang: 'es' } });
    const postcards = html.match(/<figure class="postcard[^"]*">[\s\S]*?<\/figure>/g) ?? [];

    expect(postcards.length).toBeGreaterThan(0);
    for (const postcard of postcards) {
      expect(postcard).toContain('<figcaption');
    }
  });

  /* The site has no single licence: each photo carries its own. */
  test('the footer does not present one photo licence as the site licence', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Footer, { props: { lang: 'es' } });

    expect(html).not.toContain('creativecommons.org');
  });
});
