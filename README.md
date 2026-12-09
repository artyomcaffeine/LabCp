# Catatumbo · Guía del relámpago

Sitio web estático. Hecho con [Astro](https://astro.build).

> Los textos en alemán, francés e italiano son borradores. Antes de publicarlos, un hablante nativo debe revisarlos. Están marcados con `draft_translation: true`; los textos de la interfaz de esos idiomas, con `DRAFT_LANGS` en `src/i18n/ui.ts`. Hasta entonces sus páginas llevan un aviso y `noindex`.

## Despliegue y previsualización

Necesita Node 22.12 o más reciente.

```sh
npm install
npm run dev       # Servidor de desarrollo en http://localhost:4321
npm run build     # Construye la web terminada en dist/
npm run preview   # Sirve el `dist/` ya construido, tal como quedará una vez publicado
npm run check     # Busca errores de tipos
npm test          # Pruebas de src/lib (tests/)
npm run check:csp # Tras el build: lo que la Content-Security-Policy bloquearía
npm run check:app-links # Tras el build de la app: enlaces internos que no llevan a un archivo
```

## Editar el contenido

- **Texto de las páginas:** archivos Markdown en `src/content/pages/<idioma>/`. El nombre del archivo es la URL (`es/como-llegar.md` → `/es/como-llegar/`).
- **Mapa del sitio:** como el de kyoto.travel, el menú tiene cuatro grupos: Descubre, Qué hacer, Lugares y Consejos de viaje (`src/lib/groups.ts`). Cada página elige el suyo con `group` en su frontmatter, y su posición dentro de él con `order`. El menú, el pie y la página de inicio se arman solos a partir de eso.
- **Nombres de los grupos, botones y página de inicio:** `src/i18n/ui.ts`.

## Vista previa para el cliente en GitHub Pages

1. Sube esta carpeta a un repositorio de GitHub.
2. En GitHub, ve a **Settings → Pages → Source** y elige **GitHub Actions**.
3. Listo: `.github/workflows/deploy.yml` publica `https://<usuario>.github.io/<repo>/` con cada push a `main` que pasa CI (`.github/workflows/ci.yml`).

La vista previa está marcada como `noindex`, así que los buscadores no la indexan. Para el hosting final, ejecuta `SITE_URL=https://<dominio> npm run build` y sube `dist/` a cualquier hosting estático. Con `SITE_URL`, cada página dice a los buscadores dónde está en los otros idiomas (`hreflang`) y cuál es su URL (`canonical`), lleva la tarjeta de los enlaces compartidos (Open Graph, con su foto), y se generan `sitemap.xml` y la línea `Sitemap:` de `robots.txt`.

## Créditos

Fotografías: Fernando Flores, Yinette Bracho Padilla, Yoser Linares y Juan Pablo Bottaro, en Wikimedia Commons (CC BY 3.0, CC BY-SA 2.0 y CC BY-SA 4.0); retratos y bandera de dominio público. Cada foto lleva su crédito. Faltan los de `capybara-egret.jpg` y `lightning-stilt-house-pink.jpg`, de fuente desconocida (ver `tests/credits.test.ts`). Iconos: Lucide (ISC). Tipografías: Fraunces, DM Sans, DM Mono y Federo (SIL OFL).
