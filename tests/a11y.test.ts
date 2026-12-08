import { describe, expect, test } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import ForecastPanel from '../src/components/ForecastPanel.astro';
import MapPanel from '../src/components/MapPanel.astro';
import Topbar from '../src/components/Topbar.astro';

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
