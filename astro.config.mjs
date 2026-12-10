import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { DEFAULT_LANG, LANGS } from './src/i18n/ui.ts';
import { HOSTS } from './src/lib/hosts.ts';
import { licenceLinks } from './src/lib/licence-links.ts';
import { photoRows } from './src/lib/photo-rows.ts';

/* PUBLIC_DEPLOY_TARGET=pages compila la vista previa de GitHub Pages, desplegada en
   https://<owner>.github.io/<repo>/. GitHub Actions define GITHUB_REPOSITORY ("owner/repo"),
   así que no hay que editar nada aquí. Sin la variable, el sitio se compila para la raíz (/),
   que es lo que necesitan el hosting final y la app.
   Solo el usuario va en minúsculas (el dominio github.io siempre lo está): la ruta del repo
   distingue mayúsculas, así que se deja tal cual (/LabCp/). */
const pages = process.env.PUBLIC_DEPLOY_TARGET === 'pages';

/* MapLibre pesa 1,1 MB minificado y no se puede partir: se descarga solo cuando el mapa va a verse
   (MapPanel.astro). El aviso de Vite salta por encima de este tamaño: un trozo nuevo más grande sí avisa. */
const MAPLIBRE_KB = 1200;
const [owner = 'owner', repo = 'catatumbo-web'] = (process.env.GITHUB_REPOSITORY ?? '').split('/').filter(Boolean);

export default defineConfig({
  output: 'static',
  /* SITE_URL es el dominio del hosting final (SITE_URL=https://ejemplo.com npm run build): sin él, la web no lleva
     los <link rel="alternate" hreflang> que dicen a los buscadores dónde está cada página en otro idioma, ni
     canonical, ni la tarjeta Open Graph de los enlaces compartidos, ni sitemap.xml (src/lib/seo.ts). */
  site: pages ? `https://${owner.toLowerCase()}.github.io` : process.env.SITE_URL,
  base: pages ? `/${repo}` : '/',
  trailingSlash: 'always',
  /* Al pasar el ratón o el foco por un enlace interno, la página se descarga: el clic la abre sin esperar. */
  prefetch: { prefetchAll: true },
  /* Créditos de las fotos Markdown con enlace a su licencia (src/lib/licence-links.ts), y fotos al lado del texto,
     alternando de lado (src/lib/photo-rows.ts). */
  /* Sin resaltado de código: el contenido no tiene bloques de código, y Shiki usa estilos en línea que la CSP
     bloquearía. */
  markdown: { processor: satteri({ hastPlugins: [licenceLinks, photoRows] }), syntaxHighlight: false },
  /* Los idiomas salen de src/i18n/ui.ts: uno nuevo se añade solo allí. */
  i18n: {
    defaultLocale: DEFAULT_LANG,
    locales: [...LANGS],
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
        `connect-src 'self' ${HOSTS.join(' ')}`,
        "img-src 'self' data: blob:",
        "worker-src 'self' blob:",
        "object-src 'none'",
        "base-uri 'self'",
      ],
    },
  },
  vite: { build: { chunkSizeWarningLimit: MAPLIBRE_KB } },
});
