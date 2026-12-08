/* Comprueba el build (dist/) contra su Content-Security-Policy, como haría el navegador: cada página tiene su <meta>,
   y cada <script> y <style> en línea tiene su hash en script-src o style-src. Los atributos style="…", onclick="…"
   (cualquier on…) y los enlaces javascript: no se permiten.
   Sin esto, un script en línea nuevo (is:inline) pasa los tests y el build, y en la web publicada no se ejecuta.
   No ve lo que los scripts crean después (innerHTML, como la lista de ForecastPanel): ahí, estilos por CSSOM o clases.

     npm run build && npm run check:csp      →  "CSP: 82 páginas, todo permitido"  o la lista de lo bloqueado */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
const META = /<meta http-equiv="content-security-policy" content="([^"]*)"/;

/* Tipos de <script> que el navegador no ejecuta: la CSP no los mira. */
const DATA_TYPES = ['application/json', 'application/ld+json'];

/* Cuánto del código bloqueado se muestra en el aviso. */
const EXCERPT = 40;

/* Todas las páginas del build. */
function pagesIn(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return pagesIn(path);
    }

    return entry.name.endsWith('.html') ? [path] : [];
  });
}

/* "script-src 'self' 'sha256-…'; style-src …" → { 'script-src': ["'self'", "'sha256-…'"], … } */
function directivesOf(policy) {
  return Object.fromEntries(policy.split(';').map((d) => d.trim().split(/\s+/)).filter(([name]) => name).map(([name, ...sources]) => [name, sources]));
}

const hashOf = (code) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`;

/* Lo que la CSP de una página bloquearía. Ej.: ['dist/es/index.html: <script> «(function () {…» sin hash'] */
function blockedIn(page) {
  const html = readFileSync(page, 'utf8');
  const policy = META.exec(html)?.[1];
  if (!policy) {
    return [`${page}: sin <meta> de CSP`];
  }

  const csp = directivesOf(policy);
  const scripts = csp['script-src-elem'] ?? csp['script-src'] ?? [];
  const styles = csp['style-src-elem'] ?? csp['style-src'] ?? [];
  const blocked = [];

  for (const [, attrs, code] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    const type = /\btype="([^"]*)"/.exec(attrs)?.[1];
    if (/\bsrc=/.test(attrs) || DATA_TYPES.includes(type)) {
      continue;
    }

    if (!scripts.includes(hashOf(code))) {
      blocked.push(`${page}: <script> «${code.trim().slice(0, EXCERPT)}…» sin hash en script-src`);
    }
  }

  for (const [, code] of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
    if (!styles.includes(hashOf(code))) {
      blocked.push(`${page}: <style> «${code.trim().slice(0, EXCERPT)}…» sin hash en style-src`);
    }
  }

  /* Los atributos, fuera del código de los scripts: un script puede contener el texto style="…" sin usarlo. */
  const markup = html.replace(/<script[^>]*>[\s\S]*?<\/script>/g, '');

  for (const [attr] of markup.matchAll(/\sstyle="[^"]*"/g)) {
    blocked.push(`${page}: atributo${attr} (la CSP no permite estilos en línea)`);
  }

  for (const [attr] of markup.matchAll(/\son[a-z]+="[^"]*"/g)) {
    blocked.push(`${page}: atributo${attr} (la CSP no permite scripts en atributos)`);
  }

  for (const [attr] of markup.matchAll(/\shref="javascript:[^"]*"/gi)) {
    blocked.push(`${page}: enlace${attr} (la CSP no permite javascript:)`);
  }

  return blocked;
}

const pages = pagesIn(DIST);
const blocked = pages.flatMap(blockedIn);

if (blocked.length > 0) {
  console.error(`CSP: ${blocked.length} bloqueado(s):\n${blocked.join('\n')}`);
  process.exit(1);
}

console.log(`CSP: ${pages.length} páginas, todo permitido`);
