import { defineConfig } from 'vite';

// Relative paths, so the built game runs from any folder or static host.
export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 900,
    rolldownOptions: { input: ['index.html', 'wall.html', 'page.html'] },
  },
});
