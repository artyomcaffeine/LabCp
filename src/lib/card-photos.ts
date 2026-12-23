/* Foto de cada tarjeta de la página de inicio (components/PlaceCard.astro): una foto de su propia página, con su
   crédito. Fotografía e Itinerario no tienen fotos propias: usan una de otra página afín (Temporadas, Pueblos). Temporadas usa
   una del Parque: su atardecer ya está en la bienvenida (pages/[lang]/index.astro).
   El crédito es un Credit de Commons o, para las fotos del censo hotelero, la clave de su texto en i18n/ui.ts. */
import type { ImageMetadata } from 'astro';
import type { UIKey } from '../i18n/ui';
import { HERO_PHOTO, type Credit } from './credits';
import type { PageKey } from './pages';
import hero from '../assets/img/catatumbo-01.jpg';
import humboldt from '../assets/img/humboldt-1843.jpg';
import dusk from '../assets/img/lake-at-dusk.jpg';
import egret from '../assets/img/great-egret.jpg';
import stiltHouse from '../assets/img/stilt-house-park.jpg';
import bolt from '../assets/img/bolt-over-lake.jpg';
import branching from '../assets/img/branching-bolt.jpg';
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
  lightning: { src: bolt, credit: { text: FLORES, url: `${COMMONS}Catatumbo_Lightning_-_Rayo_del_Catatumbo_%2825385580334%29.jpg` } },
  /* Dominio público: sin licencia en el texto, que así no depende del idioma. */
  history: { src: humboldt, credit: { text: 'Joseph Karl Stieler · Wikimedia Commons', url: `${COMMONS}Stieler,_Joseph_Karl_-_Alexander_von_Humboldt_-_1843.jpg` } },
  seasons: { src: dusk, credit: { text: 'Juan Pablo Bottaro · Wikimedia Commons · CC BY-SA 4.0', url: `${COMMONS}Lago_en_llamas.jpg` } },
  responsible: { src: egret, credit: { text: FLORES, url: `${COMMONS}Great_Egret_Garza_Real_%28Ardea_alba_egretta%29_%2824754473973%29.jpg` } },
  tours: { src: stiltHouse, credit: { text: BRACHO, url: `${COMMONS}Palafito_en_medio_del_Parque_nacional.jpg` } },
  photography: { src: branching, credit: { text: FLORES, url: `${COMMONS}Catatumbo_Lightning_-_Rayo_del_Catatumbo_%2822668686290%29.jpg` } },
  park: { src: lake, credit: { text: BRACHO, url: `${COMMONS}Lago_de_Maracaibo_desde_el_Parque_nacional.jpg` } },
  villages: { src: ologa, credit: { text: BRACHO, url: `${COMMONS}Palafitos_del_pueblo_de_Olog%C3%A1.jpg` } },
  itinerary: { src: puertoConcha, credit: { text: 'Yoser Linares · Wikimedia Commons · CC BY-SA 4.0', url: `${COMMONS}Puerto_Concha.jpg` } },
  lodging: { src: rinconAndino, credit: 'hotels.photoCredit' },
};

/* Para una página nueva que aún no tiene foto de tarjeta: la de la portada. */
export const CARD_PHOTO_FALLBACK: CardPhoto = { src: hero, credit: HERO_PHOTO };
