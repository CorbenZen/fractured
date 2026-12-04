import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Split the big third-party libraries into their own chunks so the browser can
// cache them separately from the game code (which changes far more often).
function vendorChunk(id) {
  if (!id.includes('node_modules')) return undefined;
  if (id.includes('@dimforge') || id.includes('@react-three/rapier')) return 'vendor-physics';
  if (id.includes('postprocessing')) return 'vendor-postfx';
  if (id.includes('@react-three')) return 'vendor-r3f';
  if (id.includes('/three/')) return 'vendor-three';
  if (id.includes('/react') || id.includes('/scheduler/')) return 'vendor-react';
  return 'vendor';
}

export default defineConfig({
  plugins: [react()],
  build: {
    // The game code itself is one large module (Game.tsx is ~480 KB of source),
    // so allow a bigger chunk before Vite warns.
    chunkSizeWarningLimit: 2600,
    rollupOptions: {
      output: { manualChunks: vendorChunk },
    },
  },
});
