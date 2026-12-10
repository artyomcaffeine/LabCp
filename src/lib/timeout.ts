/* Una señal que aborta un fetch tras `ms`. AbortSignal.timeout no existe en Safari < 16 (iOS 15).
   Ej.: fetch(url, { signal: timeout(10000) }) */
export function timeout(ms: number): AbortSignal {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);

  return controller.signal;
}
