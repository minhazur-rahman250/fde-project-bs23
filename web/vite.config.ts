import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // The app always calls /api. nginx forwards it in Docker; here the development server does.
    proxy: {
      '/api': {
        // The UI tests in e2e/ start an API of their own.
        target: process.env.API_ORIGIN ?? 'http://localhost:3000',
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/unit/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', 'src/api/schema.d.ts'],
      reporter: ['text-summary', 'html', 'lcov', 'json-summary'],
      thresholds: { lines: 80 },
    },
  },
});
