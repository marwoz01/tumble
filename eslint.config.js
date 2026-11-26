// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'dist-*/*'],
  },
  {
    // React Three Fiber elements take three.js props (args, intensity, ...) that the DOM rule does not know.
    files: ['src/scene/**/*.tsx'],
    rules: { 'react/no-unknown-property': 'off' },
  },
  {
    // jest.mock factories must use require.
    files: ['**/__tests__/**'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
]);
