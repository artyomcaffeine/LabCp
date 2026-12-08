import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import Footer from '../src/components/Footer.astro';
import Topbar from '../src/components/Topbar.astro';

/* On phones the menu opens with JavaScript. Without it, the menu icon links to the footer's sitemap instead.

     JavaScript:     ☰ <button id="menu-toggle">  → opens the dropdown
     no JavaScript:  ☰ <a href="#site-map">        → jumps to <nav id="site-map"> in the footer */
const SITE_MAP = 'site-map';

async function render(component: Parameters<AstroContainer['renderToString']>[0], props: Record<string, unknown>) {
  const container = await AstroContainer.create();
  return container.renderToString(component, { props, slots: { default: '' } });
}

describe('phone menu without JavaScript', () => {
  test('the top bar has a fallback link to the sitemap', async () => {
    const html = await render(Topbar, { lang: 'es', alternates: [] });
    const fallback = /<noscript>([\s\S]*?)<\/noscript>/.exec(html)?.[1] ?? '';

    expect(fallback).toMatch(new RegExp(`<a [^>]*class="ct-menu-button"[^>]*href="#${SITE_MAP}"|<a [^>]*href="#${SITE_MAP}"[^>]*class="ct-menu-button"`));
  });

  test('the footer sitemap is the link target', async () => {
    const html = await render(Footer, { lang: 'es' });

    expect(html).toMatch(new RegExp(`<nav [^>]*id="${SITE_MAP}"`));
  });

  /* A media query, not <noscript><style>: the Content-Security-Policy blocks inline styles. */
  test('the JavaScript button is hidden', () => {
    const css = readFileSync('src/styles/site.css', 'utf8');

    expect(css).toMatch(/@media\s*\(\s*scripting:\s*none\s*\)\s*\{(?:[^{}]*\{[^}]*\})*[^{}]*#menu-toggle\s*\{[^}]*display:\s*none/);
  });
});
