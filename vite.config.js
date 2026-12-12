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
      // Découpage : Three.js à part (change rarement, mis en cache), puis les molécules et les chapitres ; chargés
      // en parallèle au démarrage (la visite doit pouvoir sauter à tout instant : pas de chapitre chargé à la demande)
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 3 },
            { name: 'molecules', test: /src[\\/]molecules[\\/]/, priority: 2 },
            { name: 'chapters', test: /src[\\/]chapters[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
});
