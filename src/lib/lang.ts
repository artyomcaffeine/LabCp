/* El idioma que eligió el visitante, guardado en localStorage: la próxima vez que entre por la raíz del sitio,
   va directo a ese idioma (ver pages/index.astro). */
import { write } from './storage';

export const LANG_KEY = 'ct.lang';

/* Como texto, sin JSON: la raíz lo lee con localStorage.getItem en un script en línea. */
export function rememberLang(lang: string) {
  write(LANG_KEY, lang);
}
