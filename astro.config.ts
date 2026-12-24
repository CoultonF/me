/// <reference types="node" />
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// Cloudflare adapter uses workerd in dev which breaks many Node deps
// https://github.com/withastro/astro/issues/15319
// Only load adapter for build; dev uses Node runtime
const isBuild = process.argv.includes('build');

export default defineConfig({
  // Public pages opt in to static with `prerender = true`. The default stays 'server' so that a
  // private page can't be published as a static file, which would skip the login check.
  output: 'server',
  ...(isBuild && {
    adapter: (await import('@astrojs/cloudflare')).default({ imageService: 'compile' }),
    // 'file' writes code.html, which Pages serves at /code; code/index.html would redirect to /code/.
    build: { format: 'file' },
    // Only the server-rendered pages under /private use the image endpoint, so it sits behind the same login.
    image: { endpoint: { route: '/private/_image', entrypoint: undefined } },
  }),
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
