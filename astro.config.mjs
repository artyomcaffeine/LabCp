import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { OPENFREEMAP, OPEN_METEO } from './src/lib/hosts.ts';
import { photoRows } from './src/lib/photo-rows.ts';

/* PUBLIC_DEPLOY_TARGET=pages compila la vista previa de GitHub Pages, desplegada en
   https://<owner>.github.io/<repo>/. GitHub Actions define GITHUB_REPOSITORY ("owner/repo"),
   así que no hay que editar nada aquí. Sin la variable, el sitio se compila para la raíz (/),
   que es lo que necesitan el hosting final y la app.
   Solo el usuario va en minúsculas (el dominio github.io siempre lo está): la ruta del repo
   distingue mayúsculas, así que se deja tal cual (/LabCp/). */
const pages = process.env.PUBLIC_DEPLOY_TARGET === 'pages';
const [owner = 'owner', repo = 'catatumbo-web'] = (process.env.GITHUB_REPOSITORY ?? '').split('/').filter(Boolean);

export default defineConfig({
  output: 'static',
  site: pages ? `https://${owner.toLowerCase()}.github.io` : undefined,
  base: pages ? `/${repo}` : '/',
  trailingSlash: 'always',
  /* Fotos de las páginas Markdown al lado del texto, alternando de lado (src/lib/photo-rows.ts). */
  /* Sin resaltado de código: el contenido no tiene bloques de código, y Shiki usa estilos en línea que la CSP
     bloquearía. */
  markdown: { processor: satteri({ hastPlugins: [photoRows] }), syntaxHighlight: false },
  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'en', 'de', 'fr', 'it'],
    routing: { prefixDefaultLocale: true },
  },
  /* Content-Security-Policy en un <meta> de cada página: GitHub Pages y la app no permiten cabeceras.
     Astro añade los hashes de sus scripts y estilos; nada más puede ejecutarse, aunque llegue por
     innerHTML. Fuera del sitio solo se piden el mapa (OpenFreeMap) y el tiempo (Open-Meteo): src/lib/hosts.ts.
     data: y blob: son los iconos de los controles y las imágenes internas de MapLibre. */
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        `connect-src 'self' ${OPENFREEMAP} ${OPEN_METEO}`,
        "img-src 'self' data: blob:",
        "worker-src 'self' blob:",
        "object-src 'none'",
        "base-uri 'self'",
      ],
    },
  },
});
