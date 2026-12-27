import { readdirSync } from 'node:fs';
import { defineConfig } from 'vite';

/**
 * Chat apps show a picture next to a link. They read it from the page and never see what comes after the #,
 * so every headline needs a page of its own: a copy of page.html with another picture.
 */
const headlinePages = {
  name: 'headline-pages',
  enforce: 'post',
  generateBundle(_options, bundle) {
    const page = bundle['page.html'].source;
    for (const picture of readdirSync('public/news')) {
      this.emitFile({
        type: 'asset',
        fileName: picture.replace('.jpg', '.html'),
        source: page.replace('player.jpg', `news/${picture}`),
      });
    }
  },
};

// Relative paths, so the built game runs from any folder or static host.
export default defineConfig({
  base: './',
  plugins: [headlinePages],
  build: {
    chunkSizeWarningLimit: 900,
    rolldownOptions: { input: ['index.html', 'wall.html', 'page.html'] },
  },
});
