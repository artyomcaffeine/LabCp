/* El relámpago a lo largo del año: cuánto relampaguea cada mes y los episodios conocidos. Datos fijos, del build.

   Los niveles son aproximados: leídos de la gráfica de actividad diaria de Bürgesser et al. (2012), datos de la red
   WWLLN entre 2005 y 2010. Baissac et al. (2025) encuentran el mismo ciclo entre 2014 y 2024. Cuando haya cifras
   por mes y año, sustituyen a estos niveles.

     ene feb mar abr may jun jul ago sep oct nov dic
     ▁   ▁   ▃   ▅   ▅   ▃   ▃   ▃   ▅   █   ▃   ▁ */
import type { UIKey } from '../i18n/ui';
import { ZONE } from './lake';

/* Nivel de actividad de un mes, de menos a más. */
export const Activity = { Low: 'low', Medium: 'medium', High: 'high', Peak: 'peak' } as const;
export type Activity = (typeof Activity)[keyof typeof Activity];

/* De enero a diciembre. Dos máximos (abril–mayo y octubre), con la estación seca (enero–febrero) casi sin rayos. */
export const MONTHLY: readonly Activity[] = [
  Activity.Low, Activity.Low, Activity.Medium, Activity.High, Activity.High, Activity.Medium,
  Activity.Medium, Activity.Medium, Activity.High, Activity.Peak, Activity.Medium, Activity.Low,
];

/* Un episodio documentado, de un mes a otro ('AAAA-MM'), con su texto en src/i18n/ui.ts. */
export interface LightningEvent { from: string; to: string; text: UIKey }

/* Enero a marzo de 2010: la sequía de El Niño detuvo el relámpago (Wikipedia, The Guardian). */
export const EVENTS: readonly LightningEvent[] = [{ from: '2010-01', to: '2010-03', text: 'year.pause2010' }];

/* Los estudios de los que salen los niveles. */
export const SOURCES = [
  { name: 'Bürgesser et al. 2012', url: 'https://doi.org/10.1016/j.jastp.2012.01.013' },
  { name: 'Baissac et al. 2025', url: 'https://doi.org/10.1029/2025JD044030' },
];

/* El mes en el lago, de 1 (enero) a 12. Ej.: el 1 de marzo a las 02:00 UTC → 2 (aún es febrero en Caracas). */
export function lakeMonth(now = new Date()): number {
  return Number(new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: ZONE }).format(now));
}
