import { resolve } from 'path';
import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@sports-event-explorer/shared-models': resolve(
        __dirname,
        '../../libs/shared-models/src/index.ts'
      ),
    },
  },
  test: {
    globals: false,
    environment: 'node',
    include: ['src/**/*.spec.ts', 'src/**/*.test.ts'],
    passWithNoTests: true,
    testTimeout: 30000,
    env: {
      // Point EventsService at the source assets so no compiled build is needed
      ASSETS_DIR: resolve(__dirname, '../server/src/assets'),
    },
  },
  plugins: [swc.vite({ module: { type: 'es6' } })],
});
