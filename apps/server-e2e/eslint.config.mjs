import baseConfig from '../../eslint.config.mjs';

export default [
  ...baseConfig,
  {
    // E2E specs intentionally reach into the server app to bootstrap
    // NestJS in-process with supertest. The boundary rule is relaxed here.
    files: ['src/**/*.spec.ts', 'src/**/*.test.ts'],
    rules: {
      '@nx/enforce-module-boundaries': 'off',
    },
  },
];
