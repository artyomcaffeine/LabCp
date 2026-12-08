/* El tiempo de ahora mismo en Congo Mirador (Open-Meteo), para el widget de la barra superior.
   Guarda la última lectura en localStorage (ct.now) y no vuelve a pedirla hasta pasados 15 minutos,
   así navegar entre páginas no repite la petición. */
import { openMeteo } from './open-meteo';
import { load, save } from './storage';
import { isStorm } from './wmo';

const QUERY = { current: 'temperature_2m,is_day,weather_code' };

const STORE = 'ct.now';
const FRESH_MS = 15 * 60 * 1000;

/* Qué icono va junto a la temperatura. El valor es el data-sky del icono en NowWidget. */
const SKY = { Day: 'day', Night: 'night', Storm: 'storm' } as const;
export type Sky = (typeof SKY)[keyof typeof SKY];

export interface Now { temp: number; sky: Sky }
interface Saved { at: number; now: Now }

/* Una lectura guardada entera: una vieja o dañada se pide de nuevo, no se muestra como "NaN °C". */
function isSaved(value: unknown): value is Saved {
  const saved = value as Saved | null;
  return typeof saved?.at === 'number' && typeof saved.now?.temp === 'number' && Object.values(SKY).includes(saved.now.sky);
}

/* La lectura guardada, si tiene menos de 15 minutos. */
function cached(): Now | null {
  const saved = load(STORE, isSaved);
  if (!saved || Date.now() - saved.at > FRESH_MS) {
    return null;
  }

  return saved.now;
}

function skyOf(code: number, isDay: number): Sky {
  if (isStorm(code)) {
    return SKY.Storm;
  }

  return isDay ? SKY.Day : SKY.Night;
}

/* Petición en curso: si se pide otra vez antes de que responda, se reutiliza en vez de repetirla. */
let pending: Promise<Now | null> | null = null;

/* Tras un fallo no se vuelve a pedir hasta pasados 5 minutos: el widget pregunta cada minuto, y sin conexión
   cada intento podría esperar hasta 15 s. */
const RETRY_MS = 5 * 60 * 1000;
let retryAt = 0;

/* Al volver la conexión se pregunta ya, sin esperar los 5 minutos. (Sin `window`, como en los tests, no hay evento.) */
globalThis.addEventListener?.('online', () => {
  retryAt = 0;
});

/* El navegador sabe que no hay red (modo avión, sin wifi). Si no lo sabe, se intenta. */
const offline = () => globalThis.navigator?.onLine === false;

/* La temperatura y el cielo de ahora. null si no hay conexión ni lectura reciente. */
export async function fetchNow(): Promise<Now | null> {
  const hit = cached();
  if (hit) {
    return hit;
  }

  if (offline() || Date.now() < retryAt) {
    return null;
  }

  pending ??= download()
    .then((now) => {
      retryAt = now ? 0 : Date.now() + RETRY_MS;
      return now;
    })
    .finally(() => { pending = null; });

  return pending;
}

async function download(): Promise<Now | null> {
  try {
    const current = ((await openMeteo(QUERY)) as { current?: Record<string, number> } | null)?.current;
    if (typeof current?.temperature_2m !== 'number') {
      return null;
    }

    const now: Now = { temp: current.temperature_2m, sky: skyOf(current.weather_code, current.is_day) };
    save(STORE, { at: Date.now(), now } satisfies Saved);

    return now;
  } catch {
    return null;
  }
}
