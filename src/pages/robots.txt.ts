/* /robots.txt: todo permitido, y dónde está el sitemap cuando lo hay (ver sitemap.xml.ts). */
import type { APIRoute } from 'astro';
import { asset, preview } from '../lib/pages';
import { robotsTxt } from '../lib/seo';

export const GET: APIRoute = ({ site }) => {
  const sitemap = site && !preview ? new URL(asset('sitemap.xml'), site).href : undefined;
  return new Response(robotsTxt(sitemap));
};
