/* /sitemap.xml: las páginas que se indexan (src/lib/seo.ts). Sin dominio final (la app, o sin SITE_URL) o en la
   vista previa (noindex), va vacío. */
import type { APIRoute } from 'astro';
import { indexedUrls, preview } from '../lib/pages';
import { sitemapXml } from '../lib/seo';

export const GET: APIRoute = async ({ site }) => {
  const urls = site && !preview ? (await indexedUrls()).map((path) => new URL(path, site).href) : [];
  return new Response(sitemapXml(urls), { headers: { 'Content-Type': 'application/xml' } });
};
