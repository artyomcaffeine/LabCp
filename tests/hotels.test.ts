import { expect, test } from 'vitest';
import { telUrl } from '../src/lib/hotels';

test.each([
  ['0414-7496813', 'tel:+584147496813'],
  ['0261 123 4567', 'tel:+582611234567'],
])('telUrl(%s) dials Venezuela from abroad', (phone, url) => {
  expect(telUrl(phone)).toBe(url);
});
