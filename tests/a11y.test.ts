import { describe, expect, test } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import ForecastPanel from '../src/components/ForecastPanel.astro';
import MapPanel from '../src/components/MapPanel.astro';
import Topbar from '../src/components/Topbar.astro';
import Footer from '../src/components/Footer.astro';
import PlaceCard from '../src/components/PlaceCard.astro';
import Base from '../src/layouts/Base.astro';
import type { Page } from '../src/lib/pages';
import { CARD_PHOTO_FALLBACK } from '../src/lib/card-photos';

async function render(component: Parameters<AstroContainer['renderToString']>[0], props: Record<string, unknown>) {
  const container = await AstroContainer.create();
  return container.renderToString(component, { props });
}

describe('map legend', () => {
  /* A <button> may only hold phrasing content: no <p>, <div>, headings… */
  test('buttons hold no block elements', async () => {
    const html = await render(MapPanel, { lang: 'es' });
    const buttons = html.match(/<button[^>]*>[\s\S]*?<\/button>/g) ?? [];

    expect(buttons.length).toBeGreaterThan(0);
    for (const b of buttons) {
      expect(b).not.toMatch(/<(p|div|h\d|ul|ol|li)[\s>]/);
    }
  });
});

describe('forecast panel', () => {
  /* The script rewrites the whole panel: a live panel makes screen readers read all of it, twice
     (saved forecast, then fresh). Only a short status line is announced. */
  test('is not a live region itself', async () => {
    const html = await render(ForecastPanel, { lang: 'es' });
    const panel = /<article[^>]*data-forecast[^>]*>/.exec(html)?.[0] ?? '';

    expect(panel).not.toContain('aria-live');
  });

  test('has a status line for announcements', async () => {
    const html = await render(ForecastPanel, { lang: 'es' });

    expect(html).toMatch(/<[^>]+role="status"[^>]*data-announce|<[^>]+data-announce[^>]*role="status"/);
  });
});

describe('phone menu button', () => {
  /* aria-expanded says open or closed: the name stays "Menú", not "Abrir menú" while it is open. */
  test('is named Menú, with its state in aria-expanded', async () => {
    const html = await render(Topbar, { lang: 'es', alternates: [] });
    const button = /<button[^>]*id="menu-toggle"[^>]*>/.exec(html)?.[0] ?? '';

    expect(button).toContain('aria-label="Menú"');
    expect(button).toContain('aria-expanded="false"');
  });
});

describe('home page card', () => {
  /* Ten links all named "Abrir" tell a screen reader user nothing; the arrow is decoration, not text to read out. */
  test('names its link after its page, without the arrow', async () => {
    const page = { id: 'es/relampago', data: { key: 'lightning', title: 'El relámpago', description: '…' } } as unknown as Page;
    const html = await render(PlaceCard, { lang: 'es', page, photo: CARD_PHOTO_FALLBACK, icon: 'bolt' });
    const title = /<h3[^>]*id="([^"]+)"[^>]*>El relámpago<\/h3>/.exec(html);
    const link = /<a[^>]*id="([^"]+)"[^>]*aria-labelledby="([^"]+)"[^>]*>([\s\S]*?)<\/a>/.exec(html);

    expect(title, html).not.toBeNull();
    expect(link, html).not.toBeNull();
    expect(link![2]).toBe(`${link![1]} ${title![1]}`);
    expect(link![3].replace(/<span aria-hidden="true">[^<]*<\/span>/g, '')).not.toContain('→');
  });
});

describe('skip link', () => {
  /* Keyboard users would otherwise tab through the whole top menu on every page (WCAG 2.4.1). */
  test('is the first link and leads to the main content', async () => {
    const html = await render(Base, { lang: 'es', title: 't', description: 'd' });
    const body = html.slice(html.indexOf('<body'));
    const first = /<(a|button|summary)\b[^>]*>[^<]*/.exec(body)?.[0] ?? '';

    expect(first).toMatch(/^<a [^>]*href="#main"[^>]*>Saltar al contenido$/);
    expect(body).toMatch(/<main id="main"/);
  });
});

describe('brand links', () => {
  /* Voice control users say what they see: an aria-label without the visible text breaks that (WCAG 2.5.3). */
  test.each([['top bar', Topbar], ['footer', Footer]])('%s: named by its visible text', async (_, component) => {
    const html = await render(component, { lang: 'es', alternates: [] });
    const link = /<a class="ct-brand[^>]*>/.exec(html)?.[0] ?? '';

    expect(link).not.toBe('');
    expect(link).not.toContain('aria-label');
  });
});
