/* Créditos de fotos. Las fotos son CC BY, CC BY-SA o de dominio público: cada una lleva junto a ella su autor
   y su licencia. Las de las páginas Markdown lo dicen en su propio archivo (`photoCredit` o la línea bajo la foto). */

/* Ej.: { text: 'Fernando Flores · Wikimedia Commons · CC BY-SA 2.0', url: 'https://commons.wikimedia.org/…' } */
export interface Credit { text: string; url: string }

/* Fotos de Fernando Flores (su nombre va en los metadatos del archivo) sin ficha concreta en Commons:
   se enlaza su página de autor. Las usan la portada, la bienvenida y los banners de Relámpago e Historia. */
export const FERNANDO_FLORES: Credit = {
  text: 'Fernando Flores · Wikimedia Commons · CC BY-SA 2.0',
  url: 'https://commons.wikimedia.org/wiki/User:Fernando_Flores',
};
