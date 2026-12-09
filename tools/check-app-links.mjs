/* Comprueba los enlaces internos del build de la app (dist/ de `astro build --mode app`): cada uno debe llevar a un
   archivo que exista. Capacitor responde a una ruta sin archivo (/es/relampago/) con la portada, así que un enlace
   así abre la página equivocada sin dar error (ver toFile en src/lib/pages.ts).
   Solo para el build de la app: el de la web enlaza carpetas (/es/relampago/) a propósito.

     npx astro build --mode app && npm run check:app-links   →  "Enlaces: 82 páginas, todos a un archivo"  o la lista */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

const DIST = 'dist';
/* El href de un <a>, no un data-href ni otro atributo que acabe igual. */
const LINK = /<a\s(?:[^>]*?\s)?href="([^"]*)"/g;

/* Enlaces que no son de la app: otra web, correo, teléfono… (cualquier "esquema:"), o solo un ancla en la página. */
const EXTERNAL = /^([a-z][a-z0-9+.-]*:|#)/i;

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

/* El archivo de dist/ al que lleva un enlace, con %xx descodificado como haría el navegador.
   Ej.: '/es/hoy/index.html#mapa' → 'dist/es/hoy/index.html'; '/es/caf%C3%A9/index.html' → 'dist/es/café/index.html' */
function targetOf(page, href) {
  const path = decodeURIComponent(href.split(/[?#]/)[0]);
  return path.startsWith('/') ? join(DIST, path) : join(dirname(page), path);
}

const isFile = (path) => existsSync(path) && statSync(path).isFile();

/* Los enlaces de una página que no llevan a un archivo. Ej.: ['dist/es/index.html → /es/hoy/'] */
function brokenIn(page) {
  const html = readFileSync(page, 'utf8');

  return [...html.matchAll(LINK)]
    .map(([, href]) => href)
    .filter((href) => !EXTERNAL.test(href) && !isFile(targetOf(page, href)))
    .map((href) => `${page} → ${href}`);
}

const pages = pagesIn(DIST);
const broken = pages.flatMap(brokenIn);

if (broken.length > 0) {
  console.error(`Enlaces: ${broken.length} sin archivo:\n${broken.join('\n')}`);
  process.exit(1);
}

console.log(`Enlaces: ${pages.length} páginas, todos a un archivo`);
