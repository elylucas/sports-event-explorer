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
    coverage: {
      reportsDirectory: '../../coverage/apps/server',
    },
  },
  plugins: [swc.vite({ module: { type: 'es6' } })],
});
