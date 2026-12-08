import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { fetchNow as FetchNow } from '../src/lib/weather';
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

/* A fresh module per test: it remembers a request in flight and when it may retry. */
let fetchNow: typeof FetchNow;

beforeEach(async () => {
  vi.resetModules();
  ({ fetchNow } = await import('../src/lib/weather'));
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

  /* Offline, the widget ticks every minute: without a pause each tick would try again, waiting up to 15 s. */
  test('waits 5 minutes after a failure', async () => {
    const fetch = serve(CLEAR_NIGHT, 503);
    await fetchNow();

    vi.setSystemTime(Date.now() + 4 * MINUTE_MS);
    expect(await fetchNow()).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1);

    vi.setSystemTime(Date.now() + 2 * MINUTE_MS);
    await fetchNow();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test('asks again as soon as the connection is back', async () => {
    const page = new EventTarget();
    vi.stubGlobal('addEventListener', page.addEventListener.bind(page));
    vi.resetModules();
    ({ fetchNow } = await import('../src/lib/weather'));
    const fetch = serve(CLEAR_NIGHT, 503);
    await fetchNow();

    page.dispatchEvent(new Event('online'));
    await fetchNow();

    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test('does not ask while the browser is offline', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    const fetch = serve();

    expect(await fetchNow()).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  test('still uses a fresh saved reading while offline', async () => {
    serve();
    await fetchNow();
    vi.stubGlobal('navigator', { onLine: false });

    expect(await fetchNow()).toEqual({ temp: 27.4, sky: 'night' });
  });
});
