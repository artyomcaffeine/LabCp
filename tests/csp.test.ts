import { describe, expect, test } from 'vitest';
import { scriptHash } from '../src/lib/csp';

describe('scriptHash', () => {
  test('is the base64 SHA-256 that a CSP expects', () => {
    /* echo -n "alert(1)" | openssl dgst -sha256 -binary | base64 */
    expect(scriptHash('alert(1)')).toBe('sha256-bhHHL3z2vDgxUt0W3dWQOrprscmda2Y5pLsLg4GF+pI=');
  });

  test('changes with every character, whitespace included', () => {
    expect(scriptHash('alert(1)')).not.toBe(scriptHash('alert(1) '));
  });
});
