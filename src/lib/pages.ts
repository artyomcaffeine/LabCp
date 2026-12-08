/* Buscar páginas y construir sus URLs. Todos los enlaces internos pasan por estas funciones
   (getRelativeLocaleUrl añade la ruta base y el prefijo del idioma), así que nunca escribas '/es/…' a mano. */
import { getCollection, type CollectionEntry } from 'astro:content';
import { getRelativeLocaleUrl } from 'astro:i18n';
import { DRAFT_LANGS, LANGS, type Lang } from '../i18n/ui';
import { GROUPS, type Group } from './groups';

export type Page = CollectionEntry<'pages'>;
export type PageKey = Page['data']['key'];

/* Si un texto lo revisó un hablante nativo. */
export const Translation = { Reviewed: 'reviewed', Draft: 'draft' } as const;
export type Translation = (typeof Translation)[keyof typeof Translation];

/* Una página es borrador si lo es su Markdown (`draft_translation`) o los textos de su idioma (DRAFT_LANGS).
   Ej.: translationOf('de') → Draft; translationOf('en', Translation.Draft) → Draft; translationOf('en') → Reviewed. */
export function translationOf(lang: Lang, text: Translation = Translation.Reviewed): Translation {
  if (DRAFT_LANGS.includes(lang)) {
    return Translation.Draft;
  }

  return text;
}

/* El id de una entrada es '<lang>/<slug>', según su ruta dentro de src/content/pages. */
export const langOf = (page: Page) => page.id.split('/')[0] as Lang;
export const slugOf = (page: Page) => page.id.split('/').slice(1).join('/');

/* En la app (`astro build --mode app`), Capacitor responde a toda ruta sin extensión (/es/relampago/) con el
   index.html de la raíz, como si fuera una SPA. Por eso allí los enlaces apuntan al archivo: /es/relampago/index.html. */
const app = import.meta.env.MODE === 'app';
const toFile = (url: string) => (app ? url.replace(/\/?$/, '/index.html') : url);

export const homeUrl = (lang: Lang) => toFile(getRelativeLocaleUrl(lang));
export const pageUrl = (page: Page) => toFile(getRelativeLocaleUrl(langOf(page), slugOf(page)));

/* Lo que falta para que cada página exista una vez en cada idioma. Sin esto, urlOf() mandaría al inicio
   sin avisar (p. ej. desde el selector de idioma). Cuenta toda key que esté en algún idioma.
     ['de: falta "privacy"', 'en: "tours" está en en/tours, en/tours-2'] */
function translationGaps(pages: Page[]): string[] {
  const keys = [...new Set(pages.map((p) => p.data.key))];

  return LANGS.flatMap((lang) => keys.flatMap((key) => {
    const ids = pages.filter((p) => langOf(p) === lang && p.data.key === key).map((p) => p.id);
    if (ids.length === 0) {
      return [`${lang}: falta "${key}"`];
    }

    if (ids.length > 1) {
      return [`${lang}: "${key}" está en ${ids.join(', ')}`];
    }

    return [];
  }));
}

/* Para el build si a algún idioma le falta una página o la tiene dos veces. */
export function assertTranslated(pages: Page[]) {
  const gaps = translationGaps(pages);
  if (gaps.length > 0) {
    throw new Error(`Traducciones incompletas:\n${gaps.join('\n')}`);
  }
}

/* Todas las páginas, en todos los idiomas: para generar sus rutas. */
export const allPages = () => getCollection('pages');

/* El build de GitHub Pages es una vista previa para el cliente: no se indexa. */
export const preview = import.meta.env.PUBLIC_DEPLOY_TARGET === 'pages';

/* Si el texto de una página está revisado, según su Markdown (`draft_translation`). */
const textOf = (page: Page) => (page.data.draft_translation ? Translation.Draft : Translation.Reviewed);

/* Las páginas que se indexan, para el sitemap: el inicio y las páginas de cada idioma revisado, sin borradores.
   Ej.: ['/es/', '/en/', '/es/relampago/', …] */
export async function indexedUrls() {
  const homes = LANGS.filter((lang) => translationOf(lang) === Translation.Reviewed).map(homeUrl);
  const pages = (await allPages()).filter((p) => translationOf(langOf(p), textOf(p)) === Translation.Reviewed);
  return [...homes, ...pages.map(pageUrl)];
}

/* Las páginas del menú de un idioma, en orden. Las que tienen `menu: false` no salen. */
export async function pagesIn(lang: Lang) {
  const all = await getCollection('pages', (p) => langOf(p) === lang && p.data.menu);
  return all.sort((a, b) => a.data.order - b.data.order);
}

/* El menú de un idioma, por grupos (lib/groups.ts), cada uno con sus páginas en orden.
     [{ group: 'discover', pages: [relámpago, historia, …] }, { group: 'do', … }, …]
   Un grupo sin páginas en ese idioma no sale. */
export async function navIn(lang: Lang) {
  const pages = await pagesIn(lang);

  return GROUPS
    .map((group) => ({ group, pages: pages.filter((p) => p.data.group === group) }))
    .filter((g) => g.pages.length > 0);
}

/* La sección de un grupo en la página de inicio (/es/#places), para la ruta de navegación. */
export const groupUrl = (lang: Lang, group: Group) => `${homeUrl(lang)}#${group}`;

/* La URL de una página en un idioma, buscada por su key (también las que no salen en el menú). */
export async function urlOf(key: PageKey, lang: Lang) {
  const page = (await getCollection('pages', (p) => langOf(p) === lang)).find((p) => p.data.key === key);
  return page ? pageUrl(page) : homeUrl(lang);
}

/* La misma página en todos los idiomas, para el selector de idioma y los enlaces hreflang.
   Sin key (la página de inicio), cada idioma enlaza a su inicio. */
export async function alternates(key?: PageKey) {
  return Promise.all(LANGS.map(async (lang) => ({ lang, href: key ? await urlOf(key, lang) : homeUrl(lang) })));
}

/* Un archivo de public/, bajo la ruta base: asset('img/zulia.svg'). */
export const asset = (path: string) => import.meta.env.BASE_URL.replace(/\/?$/, '/') + path;
