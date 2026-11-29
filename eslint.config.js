import js from '@eslint/js';
import jsdoc from 'eslint-plugin-jsdoc';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

/**
 * Size and complexity limits for all application code, server and client alike. They keep each function
 * small enough to read in one screen and test on its own. Docs: docs/CODE_QUALITY.md.
 */
const QUALITY_RULES = {
  complexity: ['error', 10],
  'max-depth': ['error', 3],
  'max-params': ['error', 4],
  'max-nested-callbacks': ['error', 3],
  'max-lines': ['error', { max: 250, skipBlankLines: true, skipComments: true }],
  'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }],
  'no-console': 'error',
  'consistent-return': 'error',
  'no-shadow': 'error',
  'no-param-reassign': 'error',
  'no-nested-ternary': 'error',
  'no-implicit-coercion': 'error',
  'prefer-template': 'error',
  curly: ['error', 'multi-line'],
  // Every exported function, component and class says what it does.
  'jsdoc/require-jsdoc': [
    'error',
    {
      publicOnly: true,
      require: { FunctionDeclaration: true, ArrowFunctionExpression: true, ClassDeclaration: true },
    },
  ],
  'jsdoc/check-param-names': 'error',
  'jsdoc/check-tag-names': ['error', { definedTags: ['template'] }],
  'jsdoc/no-undefined-types': 'off',
};

const APP_CODE = ['server.js', 'src/**/*.js', 'web/**/*.{js,jsx}'];
const TEST_CODE = ['test/**', 'web/test/**', 'e2e/**'];

export default [
  { ignores: ['node_modules/', '**/coverage/', 'dist/', 'web-old/', 'playwright-report/', 'test-results/'] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: globals.node },
    rules: {
      eqeqeq: 'error',
      'no-var': 'error',
      'prefer-const': 'error',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  { files: APP_CODE, ignores: TEST_CODE, plugins: { jsdoc }, rules: QUALITY_RULES },
  {
    files: ['web/**/*.{js,jsx}', 'vite.config.js', 'e2e/**'],
    plugins: { 'react-hooks': reactHooks },
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } }, globals: globals.browser },
    rules: reactHooks.configs.recommended.rules,
  },
];
