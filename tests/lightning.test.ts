import { describe, expect, test } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import LightningYear from '../src/components/LightningYear.astro';
import { Activity, EVENTS, MONTHLY, SOURCES, lakeMonth } from '../src/lib/lightning';

const MONTHS = 12;
const OCTOBER = 9;

describe('monthly activity', () => {
  test('has one level per month', () => {
    expect(MONTHLY).toHaveLength(MONTHS);
  });

  /* Both studies: January and February are the quietest; October is the main peak. */
  test('is lowest in the dry season and peaks in October', () => {
    expect(MONTHLY.slice(0, 2)).toEqual([Activity.Low, Activity.Low]);
    expect(MONTHLY.indexOf(Activity.Peak)).toBe(OCTOBER);
  });
});

describe('lakeMonth', () => {
  test('counts months in lake time, not UTC', () => {
    expect(lakeMonth(new Date('2026-03-01T02:00:00Z'))).toBe(2);
    expect(lakeMonth(new Date('2026-03-01T05:00:00Z'))).toBe(3);
  });
});

describe('LightningYear', () => {
  async function render(lang: string) {
    const container = await AstroContainer.create();
    return container.renderToString(LightningYear, { props: { lang } });
  }

  test('lists every month with its level in words', async () => {
    const html = await render('es');
    const rows = [...html.matchAll(/<li [^>]*data-month="(\d+)"[^>]*>([\s\S]*?)<\/li>/g)];

    expect(rows.map((r) => Number(r[1]))).toEqual([...Array(MONTHS).keys()].map((m) => m + 1));
    expect(rows[0]![2]).toContain('ene');
    expect(rows[0]![2]).toContain('Bajo');
    expect(rows[OCTOBER]![2]).toContain('Máximo');
  });

  test('dates each documented event in the page language', async () => {
    const html = await render('en');

    expect(EVENTS).toHaveLength(1);
    expect(html).toMatch(/<time datetime="2010-01">January\s*–\s*March 2010<\/time>/);
  });

  test('links its sources', async () => {
    const html = await render('es');

    for (const { url } of SOURCES) {
      expect(html).toContain(`href="${url}"`);
    }
  });
});
