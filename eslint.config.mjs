import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

const config = [
  ...nextVitals,
  ...nextTs,
  { ignores: ['.next/**', 'public/**/*', '!public/apt-market.js', '!public/apt-visit-counter.js', '!public/apt-dx.js', '!public/apt-richgo-upgrade.js', 'next-env.d.ts'] },
  { files: ['scripts/**/*.cjs'], rules: { '@typescript-eslint/no-require-imports': 'off' } },
]

export default config
