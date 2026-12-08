import { defineConfig } from 'vitest/config'

// Birim testleri sadece testler/ klasöründen; e2e/ Playwright'a ait.
export default defineConfig({
  test: { include: ['testler/**/*.test.ts', 'araclar/apps-script-test/**/*.test.ts'] },
})
