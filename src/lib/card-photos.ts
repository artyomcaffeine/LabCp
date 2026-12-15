/* Fondo de cada tarjeta de la página de inicio (components/PlaceCard.astro): una foto de su propia página, con su
   crédito. Fotografía e Itinerario no tienen fotos propias: usan una de otra página afín (El relámpago, Pueblos).
   El crédito es un Credit de Commons o, para las fotos del censo hotelero, la clave de su texto en i18n/ui.ts. */
import type { ImageMetadata } from 'astro';
import type { UIKey } from '../i18n/ui';
import { HERO_PHOTO, type Credit } from './credits';
import type { PageKey } from './pages';
import hero from '../assets/img/catatumbo-01.jpg';
import lightning from '../assets/img/catatumbo-03.jpg';
import humboldt from '../assets/img/humboldt-1843.jpg';
import sunset from '../assets/img/sunset-congo-mirador.jpg';
import egret from '../assets/img/great-egret.jpg';
import stiltHouse from '../assets/img/stilt-house-park.jpg';
import bolt from '../assets/img/bolt-over-lake.jpg';
import lake from '../assets/img/lake-from-park.jpg';
import ologa from '../assets/img/ologa-stilt-houses.jpg';
import puertoConcha from '../assets/img/puerto-concha.jpg';
import rinconAndino from '../assets/img/hotels/rincon-andino.jpg';

export interface CardPhoto { src: ImageMetadata; credit: Credit | UIKey }

/* Autores y licencias que se repiten. */
const FLORES = 'Fernando Flores · Wikimedia Commons · CC BY-SA 2.0';
const BRACHO = 'Yinette Bracho Padilla · Wikimedia Commons · CC BY-SA 4.0';
const COMMONS = 'https://commons.wikimedia.org/wiki/File:';

export const CARD_PHOTO: Partial<Record<PageKey, CardPhoto>> = {
  lightning: { src: lightning, credit: { text: FLORES, url: `${COMMONS}Catatumbo_Lightning_-_Rayo_del_Catatumbo_%2827335885792%29.jpg` } },
  /* Dominio público: sin licencia en el texto, que así no depende del idioma. */
  history: { src: humboldt, credit: { text: 'Joseph Karl Stieler · Wikimedia Commons', url: `${COMMONS}Stieler,_Joseph_Karl_-_Alexander_von_Humboldt_-_1843.jpg` } },
  seasons: { src: sunset, credit: { text: FLORES, url: `${COMMONS}Sunset_at_Congo_Mirador_%2823978940929%29.jpg` } },
  responsible: { src: egret, credit: { text: FLORES, url: `${COMMONS}Great_Egret_Garza_Real_%28Ardea_alba_egretta%29_%2824754473973%29.jpg` } },
  tours: { src: stiltHouse, credit: { text: BRACHO, url: `${COMMONS}Palafito_en_medio_del_Parque_nacional.jpg` } },
  photography: { src: bolt, credit: { text: FLORES, url: `${COMMONS}Catatumbo_Lightning_-_Rayo_del_Catatumbo_%2825385580334%29.jpg` } },
  park: { src: lake, credit: { text: BRACHO, url: `${COMMONS}Lago_de_Maracaibo_desde_el_Parque_nacional.jpg` } },
  villages: { src: ologa, credit: { text: BRACHO, url: `${COMMONS}Palafitos_del_pueblo_de_Olog%C3%A1.jpg` } },
  itinerary: { src: puertoConcha, credit: { text: 'Yoser Linares · Wikimedia Commons · CC BY-SA 4.0', url: `${COMMONS}Puerto_Concha.jpg` } },
  lodging: { src: rinconAndino, credit: 'hotels.photoCredit' },
};

/* Para una página nueva que aún no tiene foto de tarjeta: la de la portada. */
export const CARD_PHOTO_FALLBACK: CardPhoto = { src: hero, credit: HERO_PHOTO };
