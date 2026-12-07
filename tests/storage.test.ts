import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { load, read, save, write } from '../src/lib/storage';
import { stubBrokenStorage, stubStorage } from './storage-stub';

const isNumber = (v: unknown): v is number => typeof v === 'number';

beforeEach(() => stubStorage());
afterEach(() => vi.unstubAllGlobals());

describe('text', () => {
  test('round-trips as plain text', () => {
    write('k', 'de');

    expect(read('k')).toBe('de');
    expect(localStorage.getItem('k')).toBe('de');
  });

  test('is null when missing', () => {
    expect(read('k')).toBeNull();
  });
});

describe('JSON', () => {
  test('round-trips a valid value', () => {
    save('k', 42);

    expect(load('k', isNumber)).toBe(42);
  });

  test('is null for another shape', () => {
    save('k', 'forty-two');

    expect(load('k', isNumber)).toBeNull();
  });

  test('is null for broken JSON', () => {
    write('k', '{not json');

    expect(load('k', isNumber)).toBeNull();
  });
});

describe('without storage', () => {
  test('reads null and ignores writes', () => {
    stubBrokenStorage();

    expect(() => write('k', 'de')).not.toThrow();
    expect(() => save('k', 1)).not.toThrow();
    expect(read('k')).toBeNull();
    expect(load('k', isNumber)).toBeNull();
  });
});
