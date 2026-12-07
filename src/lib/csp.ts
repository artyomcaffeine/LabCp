import { createHash } from 'node:crypto';

/* Hash de un script en línea para la Content-Security-Policy (astro.config.mjs). Astro calcula solo los de
   sus scripts procesados; los is:inline lo necesitan a mano: Astro.csp?.insertScriptHash(scriptHash(code)). */
export function scriptHash(code: string) {
  return `sha256-${createHash('sha256').update(code).digest('base64')}` as const;
}
