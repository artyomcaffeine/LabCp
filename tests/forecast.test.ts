import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { Storm, fetchOutlook, isTonight, savedOutlook, updatedAt } from '../src/lib/forecast';
import { stubStorage } from './storage-stub';

const ZONE = 'America/Caracas';
const STORE = 'ct.forecast';
const HOURS_PER_DAY = 24;
const SUNSET = '18:21';

/* Hourly values of the fake forecast. Defaults: calm, dry, no storm. */
interface Hour { weather_code: number; cape: number; precipitation_probability: number; wind_speed_10m: number }
const CALM: Hour = { weather_code: 0, cape: 0, precipitation_probability: 0, wind_speed_10m: 10 };
type Weather = (time: string) => Partial<Hour>;

/* '2026-11-09' + 1 → '2026-11-10'. */
function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);

  return d.toISOString().slice(0, 10);
}

function lakeToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(new Date());
}

/* Open-Meteo as it answers the requested URL: hours in lake time from 00:00 of
   (today − past_days), for past_days + forecast_days days.
     ?past_days=1&forecast_days=8 → 2026-11-09T00:00 … 2026-11-17T23:00 */
function openMeteo(url: string, weather: Weather) {
  const params = new URL(url).searchParams;
  const past = Number(params.get('past_days') ?? 0);
  const days = past + Number(params.get('forecast_days'));
  const first = addDays(lakeToday(), -past);

  const dates = [...Array(days).keys()].map((d) => addDays(first, d));
  const time = dates.flatMap((date) => [...Array(HOURS_PER_DAY).keys()].map((h) => `${date}T${String(h).padStart(2, '0')}:00`));
  const hours = time.map((t) => ({ ...CALM, ...weather(t) }));

  return {
    hourly: {
      time,
      weather_code: hours.map((h) => h.weather_code),
      cape: hours.map((h) => h.cape),
      precipitation_probability: hours.map((h) => h.precipitation_probability),
      wind_speed_10m: hours.map((h) => h.wind_speed_10m),
    },
    daily: { time: dates, sunset: dates.map((date) => `${date}T${SUNSET}`) },
  };
}

function serve(weather: Weather = () => ({})) {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => Response.json(openMeteo(url, weather))));
}

/* Lake time is UTC−4: '2026-11-10T02:30' → 2026-11-10T06:30Z. */
function setLakeTime(local: string) {
  vi.setSystemTime(new Date(`${local}:00-04:00`));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  stubStorage();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('fetchOutlook', () => {
  test('starts with tonight in the afternoon', async () => {
    setLakeTime('2026-11-10T15:00');
    serve();

    const { nights } = await fetchOutlook();

    expect(nights[0].date).toBe('2026-11-10');
    expect(isTonight(nights[0].date)).toBe(true);
    expect(nights).toHaveLength(7);
  });

  /* The storm is visible from 18:00 to 06:00. At 02:30 the night of the 9th is still on. */
  test('keeps the night in progress after midnight', async () => {
    setLakeTime('2026-11-10T02:30');
    serve();

    const { nights } = await fetchOutlook();

    expect(nights[0].date).toBe('2026-11-09');
    expect(isTonight(nights[0].date)).toBe(true);
  });

  test('drops the night once it is over', async () => {
    setLakeTime('2026-11-10T07:00');
    serve();

    const { nights } = await fetchOutlook();

    expect(nights[0].date).toBe('2026-11-10');
  });

  test('reads storm, rain, wind and sunset from the night hours', async () => {
    setLakeTime('2026-11-10T15:00');
    serve((t) => (t === '2026-11-11T03:00' ? { precipitation_probability: 42.6, wind_speed_10m: 31.4 } : {}));

    const [night] = (await fetchOutlook()).nights;

    expect(night).toEqual({ date: '2026-11-10', storm: Storm.Low, rain: 43, wind: 31, sunset: SUNSET });
  });

  test('ignores daytime hours', async () => {
    setLakeTime('2026-11-10T08:00');
    serve((t) => (t === '2026-11-10T12:00' ? { weather_code: 95 } : {}));

    const [night] = (await fetchOutlook()).nights;

    expect(night.storm).toBe(Storm.Low);
  });

  test.each([
    { hour: { weather_code: 95 }, storm: Storm.High },
    { hour: { cape: 1500, precipitation_probability: 50 }, storm: Storm.High },
    { hour: { cape: 1499, precipitation_probability: 50 }, storm: Storm.Mid },
    { hour: { cape: 500, precipitation_probability: 30 }, storm: Storm.Mid },
    { hour: { cape: 500, precipitation_probability: 29 }, storm: Storm.Low },
    { hour: { cape: 499, precipitation_probability: 90 }, storm: Storm.Low },
  ])('rates $hour as $storm', async ({ hour, storm }) => {
    setLakeTime('2026-11-10T15:00');
    serve((t) => (t === '2026-11-10T22:00' ? hour : {}));

    const [night] = (await fetchOutlook()).nights;

    expect(night.storm).toBe(storm);
  });

  test('throws on an HTTP error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 503 })));

    await expect(fetchOutlook()).rejects.toThrow('503');
  });

  test('throws on an unexpected body', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: true })));

    await expect(fetchOutlook()).rejects.toThrow();
  });

  /* The panel formats each date (Intl): an impossible one would throw there and leave the panel broken. */
  test('throws on a date that is not a date', async () => {
    setLakeTime('2026-11-10T15:00');
    const body = openMeteo(`https://x/?past_days=1&forecast_days=8`, () => ({}));
    const broken = JSON.parse(JSON.stringify(body).replaceAll('2026-11-11', '2026-13-45'));
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(broken)));

    await expect(fetchOutlook()).rejects.toThrow();
  });

  /* Date.parse rolls 2026-11-31 over to 1 December: the panel would show the wrong day. */
  test('throws on a day the month does not have', async () => {
    setLakeTime('2026-11-10T15:00');
    const body = openMeteo(`https://x/?past_days=1&forecast_days=8`, () => ({}));
    body.daily.time[3] = '2026-11-31';
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(body)));

    await expect(fetchOutlook()).rejects.toThrow();
  });

  test('throws on a value that is not a number', async () => {
    setLakeTime('2026-11-10T15:00');
    const body = openMeteo(`https://x/?past_days=1&forecast_days=8`, () => ({}));
    body.hourly.precipitation_probability[40] = 'x' as unknown as number;
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(body)));

    await expect(fetchOutlook()).rejects.toThrow();
  });

  /* Open-Meteo sends null for an hour it has no value for: that is not an error. */
  test('accepts missing values', async () => {
    setLakeTime('2026-11-10T15:00');
    const body = openMeteo(`https://x/?past_days=1&forecast_days=8`, () => ({}));
    body.hourly.cape[40] = null as unknown as number;
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(body)));

    await expect(fetchOutlook()).resolves.toHaveProperty('nights');
  });
});

describe('savedOutlook', () => {
  test('is null without a saved forecast', () => {
    expect(savedOutlook()).toBeNull();
  });

  test('is null with a corrupt one', () => {
    localStorage.setItem(STORE, '{not json');

    expect(savedOutlook()).toBeNull();
  });

  /* Offline: the forecast saved yesterday still shows the nights that are not over. */
  test('returns the last download, from tonight on', async () => {
    setLakeTime('2026-11-09T15:00');
    serve();
    const { at } = await fetchOutlook();

    setLakeTime('2026-11-10T15:00');
    const saved = savedOutlook();

    expect(saved?.at).toBe(at);
    expect(saved?.nights[0].date).toBe('2026-11-10');
  });
});

describe('updatedAt', () => {
  /* The panel says "Congo Mirador · hora de Venezuela": the time is lake time, wherever the visitor is.
     2026-12-07 19:00 UTC is 15:00 at the lake. */
  test('shows lake time', () => {
    expect(updatedAt(Date.UTC(2026, 11, 7, 19, 0), 'es')).toBe('7 dic, 15:00');
  });
});
