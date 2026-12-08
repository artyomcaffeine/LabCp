import { describe, expect, test } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import Base from '../src/layouts/Base.astro';
import Hero from '../src/components/Hero.astro';
import PageHeader from '../src/components/PageHeader.astro';
import { Translation } from '../src/lib/pages';

const NOINDEX = '<meta name="robots" content="noindex">';
const NOTICE = 'data-draft-notice';

/* de, fr, it: the interface text (ui.ts) is a draft. es, en: reviewed. */
const DRAFT_LANGS = ['de', 'fr', 'it'];
const REVIEWED_LANGS = ['es', 'en'];

async function render(component: Parameters<AstroContainer['renderToString']>[0], props: Record<string, unknown>) {
  const container = await AstroContainer.create();
  return container.renderToString(component, { props, slots: { default: '<p>text</p>' } });
}

/* Any page: its <head>. */
const page = (lang: string, translation?: Translation) => render(Base, { lang, title: 'T', description: 'D', translation });

/* A Markdown page: its banner. */
const header = (lang: string, translation?: Translation) => render(PageHeader, { lang, title: 'T', description: 'D', translation });

/* A home page: its hero. */
const hero = (lang: string) => render(Hero, { lang, cta: '/' });

describe('search engines', () => {
  test.each(DRAFT_LANGS)('skip %s pages', async (lang) => {
    expect(await page(lang)).toContain(NOINDEX);
  });

  test('skip a page whose Markdown text is a draft', async () => {
    expect(await page('en', Translation.Draft)).toContain(NOINDEX);
  });

  test.each(REVIEWED_LANGS)('index reviewed %s pages', async (lang) => {
    expect(await page(lang, Translation.Reviewed)).not.toContain(NOINDEX);
  });
});

describe('draft notice', () => {
  test.each(DRAFT_LANGS)('shows on %s pages and home', async (lang) => {
    expect(await header(lang)).toContain(NOTICE);
    expect(await hero(lang)).toContain(NOTICE);
  });

  test('shows on a page whose Markdown text is a draft', async () => {
    expect(await header('en', Translation.Draft)).toContain(NOTICE);
  });

  test.each(REVIEWED_LANGS)('is absent from reviewed %s pages and home', async (lang) => {
    expect(await header(lang, Translation.Reviewed)).not.toContain(NOTICE);
    expect(await hero(lang)).not.toContain(NOTICE);
  });
});
