import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    port: 5181,
    open: false,
  },
  build: {
    target: 'es2022',
  },
});
