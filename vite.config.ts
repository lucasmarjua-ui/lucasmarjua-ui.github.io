import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Root user page (lucasmarjua-ui.github.io) is served from the domain root.
export default defineConfig({
  base: '/',
  plugins: [react()],
  // three.js (the voxel dog) is its own lazy chunk.
  build: { chunkSizeWarningLimit: 600 },
});
