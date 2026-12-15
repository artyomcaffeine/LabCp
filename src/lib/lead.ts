/* Si el banner de una página muestra su resumen (`description`) bajo el título.
   Oculto, el resumen sigue sirviendo de meta descripción y en la tarjeta de la portada. */
export const Lead = { Shown: 'shown', Hidden: 'hidden' } as const;
export type Lead = (typeof Lead)[keyof typeof Lead];
