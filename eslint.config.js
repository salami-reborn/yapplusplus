const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  {
    ignores: ['node_modules/**', 'out/**', 'build/**'],
  },
  js.configs.recommended,
  {
    files: [
      'app.js',
      'clean.js',
      'dev.js',
      'eslint.config.js',
      'forge.config.js',
      'main.js',
      'preload.js',
    ],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'commonjs',
      globals: {
        ...globals.node,
      },
    },
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-unused-vars': ['error', { caughtErrors: 'none' }],
    },
  },
  {
    files: [
      'assetstore.js',
      'Extras/**/*.js',
      'docs/**/*.js',
      'plugins/**/*.js',
      'rejected/**/*.js',
    ],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'script',
      globals: {
        ...globals.browser,
        PluginHost: 'readonly',
      },
    },
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-unused-vars': ['error', { caughtErrors: 'none' }],
    },
  },
];
