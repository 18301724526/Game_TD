import importPlugin from 'eslint-plugin-import'

export default [
  // 通用忽略
  {
    ignores: ['public/**', 'src.zip'],
  },
  // 源码规则
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 2021,
      sourceType: 'module',
      globals: {
        window: 'readonly',
        document: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        requestAnimationFrame: 'readonly',
        cancelAnimationFrame: 'readonly',
        performance: 'readonly',
      },
    },
    plugins: { import: importPlugin },
    rules: {
      'no-console': 'off',
      'no-unused-vars': ['warn', { args: 'none', ignoreRestSiblings: true }],
      'import/no-restricted-paths': ['error', {
        zones: [
          { target: './src/business', from: './src/render' },
          { target: './src/business', from: './src/engine' },
          { target: './src/render',   from: './src/engine' },
          { target: './src/engine',   from: './src/render' },
          { target: './src',          from: './assets' },
        ],
      }],
    },
  },
]

