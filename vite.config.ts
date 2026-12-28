import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base ensures all assets work seamlessly on localhost AND GitHub Pages subpaths
  base: './',
  server: {
    host: true,
    port: 5173,
    open: false,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
});
