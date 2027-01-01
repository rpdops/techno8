// Two pages go into the build: the site, and the opening on its own at /film.html.
import { defineConfig } from 'vite';
export default defineConfig({ build: { rollupOptions: { input: ['index.html', 'film.html'] }, chunkSizeWarningLimit: 900 } });
