import { beforeEach, describe, expect, test, vi } from 'vitest';
import { Geolocation } from '@capacitor/geolocation';
import { LocateError, followFix, watchFix } from '../src/lib/location';

/* The plugin, replaced by a fake whose watch callback each test drives by hand. */
type Callback = (position: unknown, err?: unknown) => void;
const plugin = vi.hoisted(() => ({ callback: null as Callback | null, clearWatch: vi.fn(), watches: 0 }));

vi.mock('@capacitor/geolocation', () => ({
  Geolocation: {
    watchPosition: vi.fn(async (_options: unknown, callback: Callback) => {
      plugin.callback = callback;
      plugin.watches++;
      return `watch-${plugin.watches}`;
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
  plugin.watches = 0;
  plugin.clearWatch.mockClear();
  vi.mocked(Geolocation.watchPosition).mockClear();
});

/* pageshow as the browser fires it: persisted when the page comes back from the back/forward cache. */
function pageshow(persisted: boolean) {
  const event = new Event('pageshow');
  Object.defineProperty(event, 'persisted', { value: persisted });

  return event;
}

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

describe('followFix', () => {
  test('stops when the page is hidden', async () => {
    const page = new EventTarget();
    await followFix(vi.fn(), vi.fn(), page);

    page.dispatchEvent(new Event('pagehide'));

    expect(plugin.clearWatch).toHaveBeenCalledWith({ id: 'watch-1' });
  });

  test('follows again when the page comes back from the back/forward cache', async () => {
    const page = new EventTarget();
    const onFix = vi.fn();
    await followFix(onFix, vi.fn(), page);

    page.dispatchEvent(new Event('pagehide'));
    page.dispatchEvent(pageshow(true));
    await vi.waitFor(() => expect(Geolocation.watchPosition).toHaveBeenCalledTimes(2));
    plugin.callback!(POSITION);

    expect(onFix).toHaveBeenCalledWith({ lon: -71.8, lat: 9.38, accuracy: 12 });
  });

  test('stops when the page is hidden before the watch starts', async () => {
    const page = new EventTarget();
    const following = followFix(vi.fn(), vi.fn(), page);

    page.dispatchEvent(new Event('pagehide'));
    await following;

    expect(plugin.clearWatch).toHaveBeenCalledWith({ id: 'watch-1' });
  });

  test('stops a resumed watch when the page is hidden again before it starts', async () => {
    const page = new EventTarget();
    await followFix(vi.fn(), vi.fn(), page);

    page.dispatchEvent(new Event('pagehide'));
    page.dispatchEvent(pageshow(true));
    page.dispatchEvent(new Event('pagehide'));

    await vi.waitFor(() => expect(plugin.clearWatch).toHaveBeenCalledWith({ id: 'watch-2' }));
  });

  test('does not start twice on a normal page load', async () => {
    const page = new EventTarget();
    await followFix(vi.fn(), vi.fn(), page);

    page.dispatchEvent(pageshow(false));

    expect(Geolocation.watchPosition).toHaveBeenCalledTimes(1);
  });

  test('does not come back after a failure', async () => {
    const page = new EventTarget();
    const onFail = vi.fn();
    await followFix(vi.fn(), onFail, page);

    plugin.callback!(null, BROWSER_DENIED);
    page.dispatchEvent(new Event('pagehide'));
    page.dispatchEvent(pageshow(true));

    expect(onFail).toHaveBeenCalledWith(LocateError.Denied);
    expect(Geolocation.watchPosition).toHaveBeenCalledTimes(1);
  });
});
