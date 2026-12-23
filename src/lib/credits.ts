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

/* sunset-congo-mirador.jpg y congo-mirador-houses.jpg: las otras dos postales de la bienvenida. */
export const SUNSET_PHOTO: Credit = { text: FLORES, url: 'https://commons.wikimedia.org/wiki/File:Sunset_at_Congo_Mirador_%2823978940929%29.jpg' };
export const HOUSES_PHOTO: Credit = {
  text: 'Yinette Bracho Padilla · Wikimedia Commons · CC BY-SA 4.0',
  url: 'https://commons.wikimedia.org/wiki/File:Palafitos_de_Congo_Mirador.jpg',
};

/* Las licencias CC piden enlazar su texto, no solo nombrarla. El dominio público no tiene ficha: no se enlaza. */
const LICENCES: Record<string, string> = {
  'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0/',
  'CC BY-SA 2.0': 'https://creativecommons.org/licenses/by-sa/2.0/',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
};

/* Entre las partes de un crédito: 'Autor · Fuente · Licencia'. */
export const CREDIT_SEPARATOR = ' · ';

/* Un crédito, partido para enlazar la fuente (su ficha) y la licencia (su texto) por separado.
   Ej.: 'Autor · Wikimedia Commons · CC BY-SA 2.0'
          → { source: ['Autor', 'Wikimedia Commons'], licence: { name: 'CC BY-SA 2.0', url: 'https://creativecommons.org/…' } }
        'Autor · Public domain' → { source: ['Autor', 'Public domain'] }: sin licencia enlazable, todo es la fuente. */
export function splitCredit(text: string): { source: string[]; licence?: { name: string; url: string } } {
  const parts = text.split(CREDIT_SEPARATOR);
  const name = parts.at(-1)!;
  const url = LICENCES[name];
  if (parts.length < 2 || !url) {
    return { source: parts };
  }

  return { source: parts.slice(0, -1), licence: { name, url } };
}
