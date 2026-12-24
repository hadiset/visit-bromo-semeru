// FE-001: Astro, static output, served from /showcase/visit-brosem/ (FE-003, AS-FE-1)
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://hadiset.com',
  base: '/showcase/visit-brosem',
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  // FE-005: plain document navigation, no client router, no prefetch magic
  prefetch: false,
  devToolbar: { enabled: false },
});
