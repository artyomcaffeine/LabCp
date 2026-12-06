import { beforeEach, describe, expect, test, vi } from 'vitest';
import { LocateError, watchFix } from '../src/lib/location';

/* The plugin, replaced by a fake whose watch callback each test drives by hand. */
type Callback = (position: unknown, err?: unknown) => void;
const plugin = vi.hoisted(() => ({ callback: null as Callback | null, clearWatch: vi.fn() }));

vi.mock('@capacitor/geolocation', () => ({
  Geolocation: {
    watchPosition: vi.fn(async (_options: unknown, callback: Callback) => {
      plugin.callback = callback;
      return 'watch-1';
    }),
    clearWatch: plugin.clearWatch,
  },
}));

const POSITION = { coords: { longitude: -71.8, latitude: 9.38, accuracy: 12 } };
const BROWSER_DENIED = { code: 1 };
const APP_DENIED = { code: 'OS-PLUG-GLOC-0003' };
const TIMEOUT = { code: 3 };

beforeEach(() => {
  plugin.callback = null;
  plugin.clearWatch.mockClear();
});

describe('watchFix', () => {
  test('reports each fix', async () => {
    const onFix = vi.fn();
    await watchFix(onFix, vi.fn());

    plugin.callback!(POSITION);

    expect(onFix).toHaveBeenCalledWith({ lon: -71.8, lat: 9.38, accuracy: 12 });
  });

  test('stops and reports a denied permission', async () => {
    const onFail = vi.fn();
    await watchFix(vi.fn(), onFail);

    plugin.callback!(null, BROWSER_DENIED);

    expect(onFail).toHaveBeenCalledWith(LocateError.Denied);
    expect(plugin.clearWatch).toHaveBeenCalledWith({ id: 'watch-1' });
  });

  test('maps the app error codes', async () => {
    const onFail = vi.fn();
    await watchFix(vi.fn(), onFail);

    plugin.callback!(null, APP_DENIED);

    expect(onFail).toHaveBeenCalledWith(LocateError.Denied);
  });

  test('reports other errors as unavailable', async () => {
    const onFail = vi.fn();
    await watchFix(vi.fn(), onFail);

    plugin.callback!(null, TIMEOUT);

    expect(onFail).toHaveBeenCalledWith(LocateError.Unavailable);
  });

  test('ignores a failure after the first fix', async () => {
    const onFail = vi.fn();
    await watchFix(vi.fn(), onFail);

    plugin.callback!(POSITION);
    plugin.callback!(null, TIMEOUT);

    expect(onFail).not.toHaveBeenCalled();
    expect(plugin.clearWatch).not.toHaveBeenCalled();
  });

  test('returns a function that stops watching', async () => {
    const stop = await watchFix(vi.fn(), vi.fn());

    stop();

    expect(plugin.clearWatch).toHaveBeenCalledWith({ id: 'watch-1' });
  });
});
