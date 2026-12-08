import { vi } from 'vitest';

/* localStorage is not in Node: a Map behind the same three methods. */
export function stubStorage() {
  const items = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => { items.set(k, v); },
    removeItem: (k: string) => { items.delete(k); },
  });
}

/* Private mode in some browsers: every access throws. */
export function stubBrokenStorage() {
  const fail = () => { throw new Error('SecurityError'); };
  vi.stubGlobal('localStorage', { getItem: fail, setItem: fail, removeItem: fail });
}
