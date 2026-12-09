/* Lo que leen los buscadores: sitemap.xml (las páginas que se indexan) y robots.txt (dónde está el sitemap).
   Las rutas están en src/pages/sitemap.xml.ts y src/pages/robots.txt.ts. */

const XML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
const escapeXml = (text: string) => text.replace(/[&<>"']/g, (c) => XML_ESCAPES[c]!);

/* Ej.: ['https://ejemplo.com/es/'] → '<?xml …?><urlset …><url><loc>https://ejemplo.com/es/</loc></url></urlset>' */
export function sitemapXml(urls: string[]) {
  const entries = urls.map((url) => `<url><loc>${escapeXml(url)}</loc></url>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</urlset>\n`;
}

/* Todo permitido (las páginas que no deben salir llevan noindex). Sin dominio final no hay sitemap que citar. */
export function robotsTxt(sitemap?: string) {
  const rules = 'User-agent: *\nAllow: /\n';
  return sitemap ? `${rules}\nSitemap: ${sitemap}\n` : rules;
}
