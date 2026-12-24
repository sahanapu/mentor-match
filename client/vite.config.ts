import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Page tests take under a second, but a busy computer can stretch them past the default 5 seconds.
  test: { testTimeout: 20_000 },
});
