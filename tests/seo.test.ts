import { describe, expect, test } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import Base from '../src/layouts/Base.astro';
import banner from '../src/assets/img/catatumbo-02.jpg';
import { robotsTxt, sitemapXml } from '../src/lib/seo';

const PAGE = 'https://example.org/es/relampago/';

/* The <head> of a page at PAGE, built with or without the final site (the app has none). */
async function head(site?: string, props: Record<string, unknown> = {}) {
  const container = await AstroContainer.create({ astroConfig: { site } });
  return container.renderToString(Base, { props: { lang: 'es', title: 't', description: 'd', ...props }, request: new Request(PAGE) });
}

const meta = (html: string, property: string) =>
  new RegExp(`<meta (?:property|name)="${property}" content="([^"]*)">`).exec(html)?.[1];

/* A shared link shows a card with title, description and photo only if the page says so in absolute URLs. */
describe('canonical and social card', () => {
  test('give the page its own absolute URL', async () => {
    const html = await head('https://example.org');

    expect(html).toContain(`<link rel="canonical" href="${PAGE}">`);
    expect(meta(html, 'og:url')).toBe(PAGE);
  });

  test('carry the title, description and a large card', async () => {
    const html = await head('https://example.org');

    expect(meta(html, 'og:title')).toBe('t');
    expect(meta(html, 'og:description')).toBe('d');
    expect(meta(html, 'twitter:card')).toBe('summary_large_image');
  });

  test('show the hero photo, cropped to 1200 × 630, by default', async () => {
    const html = await head('https://example.org');

    expect(meta(html, 'og:image')).toMatch(/^https:\/\/example\.org\/.*catatumbo-01.*\.jpg/);
    expect(meta(html, 'og:image:width')).toBe('1200');
    expect(meta(html, 'og:image:height')).toBe('630');
    expect(meta(html, 'og:image:alt')).toBeTruthy();
  });

  test("show the page's own banner photo", async () => {
    const html = await head('https://example.org', { photo: banner, photoAlt: 'banner' });

    expect(meta(html, 'og:image')).toMatch(/catatumbo-02/);
    expect(meta(html, 'og:image:alt')).toBe('banner');
  });

  test('are left out without a site', async () => {
    const html = await head();

    expect(html).not.toContain('rel="canonical"');
    expect(html).not.toContain('og:');
  });
});

describe('sitemapXml', () => {
  test('lists each URL', () => {
    const xml = sitemapXml(['https://example.org/es/', 'https://example.org/en/']);

    expect(xml).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>/);
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml).toContain('<url><loc>https://example.org/es/</loc></url><url><loc>https://example.org/en/</loc></url>');
  });

  test('escapes XML characters', () => {
    expect(sitemapXml(['https://example.org/?a=1&b=2'])).toContain('<loc>https://example.org/?a=1&amp;b=2</loc>');
  });
});

describe('robotsTxt', () => {
  test('allows everything and points at the sitemap', () => {
    expect(robotsTxt('https://example.org/sitemap.xml')).toBe('User-agent: *\nAllow: /\n\nSitemap: https://example.org/sitemap.xml\n');
  });

  test('has no sitemap line without one', () => {
    expect(robotsTxt()).toBe('User-agent: *\nAllow: /\n');
  });
});
