import { join } from 'node:path'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

const include = ['packages/*/test/**/*.test.ts']

// The tests of a package use the source of the others, not the last build of them.
const resolve = {
  alias: [{ find: /^@indelvi\/(.+)$/, replacement: join(import.meta.dirname, 'packages/$1/src/index.ts') }],
}

export default defineConfig({
  test: {
    projects: [
      { resolve, test: { name: 'node', include: [...include, 'eng/test/**/*.test.ts'] } },
      {
        resolve,
        test: {
          name: 'browsers',
          include,
          browser: {
            enabled: true,
            headless: true,
            screenshotFailures: false,
            provider: playwright(),
            instances: [{ browser: 'chromium' }, { browser: 'firefox' }, { browser: 'webkit' }],
          },
        },
      },
    ],
  },
})
