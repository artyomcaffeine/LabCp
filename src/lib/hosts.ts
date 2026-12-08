/* Los servidores fuera del sitio a los que la guía pide datos. La Content-Security-Policy (astro.config.mjs) solo
   deja conectar con los de HOSTS: uno nuevo se añade aquí y a HOSTS, o el navegador lo bloquea. */
export const OPEN_METEO = 'https://api.open-meteo.com';

/* El estilo del mapa, y también sus teselas, letras e iconos. */
export const OPENFREEMAP = 'https://tiles.openfreemap.org';

export const HOSTS = [OPEN_METEO, OPENFREEMAP];
