import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Set PUBLIC_SITE_URL to the real domain before going live. Until then, Vercel's own address is used there.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : 'http://localhost:4321'),
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (page) => !/\/(careers|company-profile)\/$/.test(page) })],
  devToolbar: { enabled: false },
});
