/* El pronóstico de las próximas noches en Congo Mirador, para la página "Tiempo y ubicación".

     Open-Meteo ──fetchOutlook()──▶ localStorage (ct.forecast) ──savedOutlook()──┐
    (lib/open-meteo.ts)              (lib/storage.ts)                             │
          │                                                                     ▼
          └──────────────── nights(): una Night por noche ───────────▶ Outlook { at, nights }

   Sin conexión, savedOutlook() devuelve el último descargado, con su fecha. */
import { ZONE } from './lake';
import { openMeteo } from './open-meteo';
import { load, save } from './storage';
import { isStorm } from './wmo';

/* Lo que se pide a Open-Meteo: datos por hora, la puesta de sol, ayer y los 8 días siguientes. */
const DAYS = 8;
const HOURLY = ['weather_code', 'cape', 'precipitation_probability', 'wind_speed_10m'] as const;
const QUERY = { hourly: HOURLY.join(','), daily: 'sunset', past_days: 1, forecast_days: DAYS };

const STORE = 'ct.forecast';

/* Una noche va de las 18:00 a las 05:59 del día siguiente, en hora del lago (la de la respuesta).
   past_days=1 trae la de ayer: entre las 00:00 y las 05:59 sigue en curso. */
const NIGHT_START = '18:00';
const NIGHT_HOURS = 12;
const NIGHT_END_MS = 6 * 60 * 60 * 1000;
const NIGHTS = 7;

/* Tormenta: es una estimación, no un pronóstico de rayos.
   - probable: el modelo prevé tormenta, o mucha energía para tormentas (CAPE ≥ 1500 J/kg) y lluvia ≥ 50 %.
   - posible: energía moderada (CAPE ≥ 500 J/kg) y lluvia ≥ 30 %.
   - poco probable: el resto. */
const CAPE_HIGH = 1500;
const RAIN_HIGH = 50;
const CAPE_MID = 500;
const RAIN_MID = 30;

/* Probabilidad de tormenta. El valor es también el sufijo de la clase CSS (storm-high) y de la clave de texto (today.high). */
export const Storm = { High: 'high', Mid: 'mid', Low: 'low' } as const;
export type Storm = (typeof Storm)[keyof typeof Storm];

/* Una noche: fecha (2026-11-09), tormenta, lluvia (%) y viento (km/h) máximos, y la puesta de sol (18:21). */
export interface Night { date: string; storm: Storm; rain: number; wind: number; sunset: string }

/* Las noches desde esta noche y cuándo se descargó el pronóstico (ms). */
export interface Outlook { at: number; nights: Night[] }

type Forecast = {
  hourly: { time: string[]; weather_code: number[]; cape: number[]; precipitation_probability: number[]; wind_speed_10m: number[] };
  daily: { time: string[]; sunset: string[] };
};
interface Saved { at: number; data: Forecast }

/* La fecha de la noche de esta noche en el lago, en el formato de la respuesta: 2026-11-09.
   Es la de hace 6 horas: hasta las 05:59 sigue siendo la noche de ayer.
     10-nov 02:30 → 2026-11-09     10-nov 15:00 → 2026-11-10 */
function tonight(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(new Date(Date.now() - NIGHT_END_MS));
}

export function isTonight(date: string) {
  return date === tonight();
}

/* Cuándo se descargó el pronóstico, para "Actualizado: …", en hora del lago como el resto del panel. Ej.: 7 dic, 15:00. */
export function updatedAt(at: number, lang: string): string {
  return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: ZONE }).format(at);
}

function stormOf(cape: number, rain: number): Storm {
  if (cape >= CAPE_HIGH && rain >= RAIN_HIGH) {
    return Storm.High;
  }

  if (cape >= CAPE_MID && rain >= RAIN_MID) {
    return Storm.Mid;
  }

  return Storm.Low;
}

/* Las noches del pronóstico, desde esta noche. Se salta las que ya pasaron o no tienen sus 12 horas completas. */
function nights(f: Forecast): Night[] {
  const h = f.hourly;
  const from = tonight();
  const out: Night[] = [];

  for (const [d, date] of f.daily.time.entries()) {
    const start = h.time.indexOf(`${date}T${NIGHT_START}`);
    if (date < from || start < 0 || start + NIGHT_HOURS > h.time.length) {
      continue;
    }

    const hours = [...Array(NIGHT_HOURS).keys()].map((i) => start + i);
    const max = (values: number[]) => Math.max(...hours.map((i) => values[i] ?? 0));
    const rain = Math.round(max(h.precipitation_probability));
    const thunder = hours.some((i) => isStorm(h.weather_code[i]));
    const storm = thunder ? Storm.High : stormOf(max(h.cape), rain);
    const sunset = /T(\d\d:\d\d)$/.exec(f.daily.sunset[d] ?? '')?.[1] ?? '–';

    out.push({ date, storm, rain, wind: Math.round(max(h.wind_speed_10m)), sunset });
  }

  return out.slice(0, NIGHTS);
}

/* Una fecha de verdad (2026-11-09): el panel la formatea con Intl, que con 2026-13-45 lanza un error.
   Date.parse acepta 2026-11-31 (pasa al 1 de diciembre): la fecha tiene que volver igual. */
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isDate = (value: unknown) => typeof value === 'string' && DATE.test(value) && !Number.isNaN(Date.parse(`${value}T00:00Z`))
  && new Date(`${value}T00:00Z`).toISOString().startsWith(value);

/* Un valor por hora: un número, o null cuando Open-Meteo no lo tiene. Otra cosa se vería como "NaN %". */
const isValue = (value: unknown) => value === null || typeof value === 'number';

/* Una respuesta con todas las series que lee nights(), y de los tipos que espera. */
function valid(data: unknown): data is Forecast {
  const f = data as Forecast | null;
  const series = HOURLY.map((k) => f?.hourly?.[k] as unknown);
  const hourly = Array.isArray(f?.hourly?.time) && series.every((s) => Array.isArray(s) && s.every(isValue));
  const daily = Array.isArray(f?.daily?.time) && f.daily.time.every(isDate) && Array.isArray(f?.daily?.sunset);

  return hourly && daily;
}

const isSaved = (value: unknown): value is Saved =>
  typeof (value as Saved | null)?.at === 'number' && valid((value as Saved).data);

/* El último pronóstico guardado, o null si no hay. */
export function savedOutlook(): Outlook | null {
  const saved = load(STORE, isSaved);
  if (!saved) {
    return null;
  }

  return { at: saved.at, nights: nights(saved.data) };
}

/* Descarga el pronóstico y lo guarda. Lanza un error si no hay conexión o la respuesta no sirve. */
export async function fetchOutlook(): Promise<Outlook> {
  const data = await openMeteo(QUERY);
  if (!valid(data)) {
    throw new Error('Open-Meteo: respuesta inesperada');
  }

  const saved: Saved = { at: Date.now(), data };
  save(STORE, saved);

  return { at: saved.at, nights: nights(data) };
}
