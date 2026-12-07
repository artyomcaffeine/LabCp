import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { fetchNow } from '../src/lib/weather';
import { stubBrokenStorage, stubStorage } from './storage-stub';

const STORE = 'ct.now';
const MINUTE_MS = 60 * 1000;
const FRESH_MS = 15 * MINUTE_MS;

/* Open-Meteo's `current` block. 95: thunderstorm. */
const CLEAR_NIGHT = { temperature_2m: 27.4, is_day: 0, weather_code: 0 };

function serve(current: object = CLEAR_NIGHT, status = 200) {
  const fetch = vi.fn(async (_url: string) => (status === 200 ? Response.json({ current }) : new Response(null, { status })));
  vi.stubGlobal('fetch', fetch);

  return fetch;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-07T20:00:00-04:00'));
  stubStorage();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('fetchNow', () => {
  test('reads temperature and sky', async () => {
    serve();

    expect(await fetchNow()).toEqual({ temp: 27.4, sky: 'night' });
  });

  test.each([
    [{ ...CLEAR_NIGHT, is_day: 1 }, 'day'],
    [{ ...CLEAR_NIGHT, weather_code: 95 }, 'storm'],
    [{ ...CLEAR_NIGHT, is_day: 1, weather_code: 99 }, 'storm'],
  ])('maps %o to %s', async (current, sky) => {
    serve(current);

    expect((await fetchNow())?.sky).toBe(sky);
  });

  test('asks Open-Meteo for Congo Mirador in lake time', async () => {
    const fetch = serve();
    await fetchNow();

    const url = new URL(fetch.mock.calls[0][0]);
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast');
    expect(url.searchParams.get('latitude')).toBe('9.3859');
    expect(url.searchParams.get('longitude')).toBe('-71.8005');
    expect(url.searchParams.get('current')).toBe('temperature_2m,is_day,weather_code');
    expect(url.searchParams.get('timezone')).toBe('America/Caracas');
  });

  test('reuses a reading for 15 minutes', async () => {
    const fetch = serve();
    await fetchNow();

    vi.setSystemTime(Date.now() + FRESH_MS - MINUTE_MS);
    await fetchNow();
    expect(fetch).toHaveBeenCalledTimes(1);

    vi.setSystemTime(Date.now() + 2 * MINUTE_MS);
    await fetchNow();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test('shares one request between concurrent calls', async () => {
    const fetch = serve();

    await Promise.all([fetchNow(), fetchNow()]);

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test('is null on an HTTP error', async () => {
    serve(CLEAR_NIGHT, 503);

    expect(await fetchNow()).toBeNull();
  });

  test('is null without a temperature', async () => {
    serve({ weather_code: 0 });

    expect(await fetchNow()).toBeNull();
  });

  test('works without storage', async () => {
    stubBrokenStorage();
    serve();

    expect(await fetchNow()).toEqual({ temp: 27.4, sky: 'night' });
  });

  /* An old or damaged reading must not show "NaN °C": it is fetched again instead. */
  test('ignores a damaged saved reading', async () => {
    localStorage.setItem(STORE, JSON.stringify({ at: Date.now(), now: {} }));
    const fetch = serve();

    expect(await fetchNow()).toEqual({ temp: 27.4, sky: 'night' });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
