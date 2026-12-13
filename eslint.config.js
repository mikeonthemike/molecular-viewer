import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import solidV2Strict from 'eslint-plugin-solid/configs/v2-strict';

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    ...solidV2Strict,
    rules: {
      ...solidV2Strict.rules,
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    ignores: ['dist/', 'node_modules/', '.wrangler/'],
  },
);
