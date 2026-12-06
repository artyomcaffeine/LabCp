import { describe, expect, test } from 'vitest';
import { circle, distanceKm, heading } from '../src/lib/geo';

const PUERTO_CONCHA = { lat: 9.0336, lon: -71.7502 };
const CONGO_MIRADOR = { lat: 9.3859, lon: -71.8005 };
const DIRS = 'N NE E SE S SO O NO'.split(' ');

describe('distanceKm', () => {
  test('is zero for the same point', () => {
    expect(distanceKm(CONGO_MIRADOR, CONGO_MIRADOR)).toBe(0);
  });

  /* One degree of latitude on a 6371 km sphere: 6371 · π / 180 ≈ 111.19 km. */
  test('measures one degree of latitude', () => {
    expect(distanceKm({ lat: 0, lon: 0 }, { lat: 1, lon: 0 })).toBeCloseTo(111.19, 1);
  });

  test('is symmetric', () => {
    expect(distanceKm(PUERTO_CONCHA, CONGO_MIRADOR)).toBeCloseTo(distanceKm(CONGO_MIRADOR, PUERTO_CONCHA), 9);
  });
});

describe('heading', () => {
  test('points north from Puerto Concha to Congo Mirador', () => {
    expect(heading(PUERTO_CONCHA, CONGO_MIRADOR, DIRS)).toBe('N');
  });

  test('covers the compass rose', () => {
    const origin = { lat: 0, lon: 0 };

    expect(heading(origin, { lat: 0, lon: 1 }, DIRS)).toBe('E');
    expect(heading(origin, { lat: -1, lon: 0 }, DIRS)).toBe('S');
    expect(heading(origin, { lat: 0, lon: -1 }, DIRS)).toBe('O');
    expect(heading(origin, { lat: 1, lon: -1 }, DIRS)).toBe('NO');
  });
});

describe('circle', () => {
  test('is a closed ring around the center', () => {
    const ring = circle(CONGO_MIRADOR, 100).geometry.coordinates[0];

    expect(ring[0]).toEqual(ring[ring.length - 1]);

    /* Every vertex lies ~100 m away (the meters-per-degree constants are approximations). */
    for (const [lon, lat] of ring) {
      expect(distanceKm(CONGO_MIRADOR, { lon, lat }) * 1000).toBeCloseTo(100, -1);
    }
  });
});
