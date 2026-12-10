import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Basemap, loadBasemap } from '../src/lib/basemap';
import { openMeteo } from '../src/lib/open-meteo';

/* Safari before 16 has no AbortSignal.timeout. Fetches must still go out. */
beforeEach(() => {
  vi.stubGlobal('AbortSignal', { ...AbortSignal, timeout: undefined });
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{"version":8}')));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test('the forecast loads without AbortSignal.timeout', async () => {
  await expect(openMeteo({ current: 'temperature_2m' })).resolves.toEqual({ version: 8 });
});

test('the online basemap loads without AbortSignal.timeout', async () => {
  const { source } = await loadBasemap();

  expect(source).toBe(Basemap.Online);
});
