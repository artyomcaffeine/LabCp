/* Open-Meteo: el tiempo en Congo Mirador, en hora del lago. lib/weather.ts y lib/forecast.ts piden aquí sus datos.
   Ej.: openMeteo({ current: 'temperature_2m' }) → GET …/v1/forecast?latitude=9.3859&longitude=-71.8005&current=… */
import { OPEN_METEO } from './hosts';
import { CONGO_MIRADOR, ZONE } from './lake';
import { timeout } from './timeout';

const API = `${OPEN_METEO}/v1/forecast`;
const TIMEOUT_MS = 15000;

/* La respuesta (JSON) a lo pedido en `params`. Lanza un error sin conexión, tras 15 s sin respuesta o si
   Open-Meteo responde con un error. */
export async function openMeteo(params: Record<string, string | number>): Promise<unknown> {
  const query = new URLSearchParams({
    latitude: String(CONGO_MIRADOR.lat),
    longitude: String(CONGO_MIRADOR.lon),
    timezone: ZONE,
    ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
  });

  const res = await fetch(`${API}?${query}`, { signal: timeout(TIMEOUT_MS) });
  if (!res.ok) {
    throw new Error(`Open-Meteo ${res.status}`);
  }

  return res.json();
}
