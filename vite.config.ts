/// <reference types="vitest/config" />
import basicSsl from '@vitejs/plugin-basic-ssl';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  // GitHub Pages serves the site under /<repository-name>/.
  base: '/whatsapp-link-generator/',
  // `npm run dev:https` only: phones on the local network need HTTPS to enable sharing and the
  // clipboard, which browsers restrict to secure contexts. Uses a self-signed certificate.
  plugins: mode === 'https' ? [react(), basicSsl()] : [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      // main.tsx only mounts the app; the rest is test code.
      exclude: ['src/main.tsx', 'src/test/**', 'src/**/*.test.{ts,tsx}'],
      thresholds: { lines: 70, functions: 70, branches: 70, statements: 70 },
    },
  },
}));
