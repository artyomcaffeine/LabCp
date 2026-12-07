/* localStorage, sin sorpresas: en modo privado o sin espacio, leer da null y guardar no hace nada.
   La guía funciona igual, solo que no recuerda.

     text:   write('ct.lang', 'de')          read('ct.lang') → 'de'
     JSON:   save('ct.now', { at, now })     load('ct.now', isSaved) → { at, now } o null */

/* El texto guardado en `key`, o null. */
export function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function write(key: string, text: string) {
  try {
    localStorage.setItem(key, text);
  } catch {
    /* Sin almacenamiento: no se recuerda. */
  }
}

/* El valor guardado en `key`, si pasa `isValid`. null si no hay, no es JSON o es de otra forma (p. ej. de una
   versión anterior de la guía). */
export function load<T>(key: string, isValid: (value: unknown) => value is T): T | null {
  const text = read(key);
  if (text === null) {
    return null;
  }

  try {
    const value: unknown = JSON.parse(text);
    return isValid(value) ? value : null;
  } catch {
    return null;
  }
}

export function save(key: string, value: unknown) {
  write(key, JSON.stringify(value));
}
