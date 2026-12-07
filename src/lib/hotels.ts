/* Hoteles y posadas (src/content/hotels.yaml): la lista y el enlace para llamarlos. Los componentes los piden aquí,
   no a la colección. */
import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from '../i18n/ui';

export type Hotel = CollectionEntry<'hotels'>['data'];

/* Prefijo internacional de Venezuela: sustituye el 0 inicial al marcar desde fuera (0414-… → +58414…). */
const VE_PREFIX = '+58';

/* Todos los hoteles, ordenados por pueblo y nombre según el idioma. */
export async function hotelsIn(lang: Lang): Promise<Hotel[]> {
  const hotels = (await getCollection('hotels')).map((h) => h.data);

  return hotels.sort((a, b) => a.town.localeCompare(b.town, lang) || a.name.localeCompare(b.name, lang));
}

/* El enlace para llamar desde cualquier país. Ej.: '0414-7496813' → 'tel:+584147496813'. */
export function telUrl(phone: string) {
  return `tel:${VE_PREFIX}${phone.replace(/\D/g, '').replace(/^0/, '')}`;
}
