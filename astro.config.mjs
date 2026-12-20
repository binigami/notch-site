import {defineConfig} from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  integrations: [react()],
  build: {format: 'directory', inlineStylesheets: 'never'},
  vite: {
    plugins: [tailwindcss()],
    build: {
      assetsInlineLimit: 0,
      // The GPU renderer is conditional and Home-only. The secure build enforces
      // a separate, lower budget for all ordinary scripts.
      chunkSizeWarningLimit: 780
    }
  }
});
