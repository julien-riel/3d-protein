import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Deux pages : le récit (index.html) et la planche de contrôle des molécules.
export default defineConfig({
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        molecules: resolve(import.meta.dirname, 'molecules.html'),
      },
    },
  },
});
