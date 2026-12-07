/// <reference types="vitest/config" />
/* Vitest with Astro's Vite setup, so tests can render .astro pages and read content collections.
   Tests run in Tokyo time, far from the lake (UTC−4): code that forgets the lake's time zone fails on every machine. */
import { getViteConfig } from 'astro/config';

export default getViteConfig({ test: { env: { TZ: 'Asia/Tokyo' } } });
