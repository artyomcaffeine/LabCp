/* Créditos de fotos. Las fotos son CC BY, CC BY-SA o de dominio público: cada una lleva junto a ella su autor
   y su licencia. Las de las páginas Markdown lo dicen en su propio archivo (`photoCredit` o la línea bajo la foto). */

/* Ej.: { text: 'Fernando Flores · Wikimedia Commons · CC BY-SA 2.0', url: 'https://commons.wikimedia.org/…' } */
export interface Credit { text: string; url: string }

/* Fotos de Fernando Flores (su nombre va en los metadatos del archivo), cada una con su ficha en Commons. */
const FLORES = 'Fernando Flores · Wikimedia Commons · CC BY-SA 2.0';
const COMMONS_FILE = 'https://commons.wikimedia.org/wiki/File:Catatumbo_Lightning_-_Rayo_del_Catatumbo';

/* catatumbo-01.jpg: la portada. */
export const HERO_PHOTO: Credit = { text: FLORES, url: `${COMMONS_FILE}.jpg` };

/* catatumbo-02.jpg: la bienvenida (y el banner de Historia, que lo dice en su Markdown). */
export const WELCOME_PHOTO: Credit = { text: FLORES, url: `${COMMONS_FILE}_%2826524724696%29.jpg` };

/* Las licencias CC piden enlazar su texto, no solo nombrarla. El dominio público no tiene ficha: no se enlaza. */
const LICENCES: Record<string, string> = {
  'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0/',
  'CC BY-SA 2.0': 'https://creativecommons.org/licenses/by-sa/2.0/',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
};

/* Ej.: 'CC BY-SA 2.0' → 'https://creativecommons.org/licenses/by-sa/2.0/'; 'Public domain' → undefined. */
export const licenceUrl = (licence: string): string | undefined => LICENCES[licence];
