import {defineConfig} from 'vite';

// Relative URLs work at username.github.io and username.github.io/repository/.
export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {home: 'index.html', gallery: 'gallery.html'},
    },
  },
});
