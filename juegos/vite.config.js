import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1600,
    rolldownOptions: {
      input: { main: 'index.html', golpe: 'golpe/index.html' },
      // lo que casi nunca cambia va aparte: al actualizar «El Golpe» solo se descarga lo nuevo
      output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three/ }, { name: 'coches', test: /golpe[\\/]arte[\\/]coches[\\/](?!.*(-cerca|sonido))/ }] } },
    },
  },
});
