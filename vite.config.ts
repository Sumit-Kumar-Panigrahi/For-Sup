import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Vite configuration
 * - `base: './'` keeps the production build portable (works from a subfolder
 *   or a static file host). Media paths go through `mediaPath()` in
 *   src/lib/media.ts, which respects this base.
 * - Three.js / React Three Fiber live only in lazy chunks so the opening
 *   screen paints before any WebGL code is downloaded.
 */
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    host: true,
  },
  preview: {
    port: 4173,
    host: true,
  },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    // The lazy 3D vendor chunk is intentionally large (~240 kB gzip) and is
    // never part of the initial route; raise the warning limit accordingly.
    chunkSizeWarningLimit: 1100,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          // Three.js / React Three Fiber are deliberately NOT listed here:
          // Rollup keeps them inside the lazy 3D chunks (and a shared chunk
          // only those chunks import), so the entry never loads WebGL code
          // until a 3D scene is actually rendered.
          if (id.includes('framer-motion') || id.includes('motion-dom') || id.includes('motion-utils')) {
            return 'motion-vendor';
          }
          if (id.includes('gsap')) return 'gsap-vendor';
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('scheduler')) {
            return 'react-vendor';
          }
          return undefined;
        },
      },
    },
  },
});
