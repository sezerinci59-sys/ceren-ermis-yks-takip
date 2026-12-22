import { defineConfig } from '@playwright/test'

const ORTAK = {
  timezoneId: 'Europe/Istanbul',
  locale: 'tr-TR',
  launchOptions: { executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' },
}

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  workers: 2,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5288/ceren-ermis-yks-takip/',
    trace: 'off',
    screenshot: 'off',
    video: 'off',
    ...ORTAK,
  },
  projects: [
    {
      name: 'telefon',
      use: { ...ORTAK, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
    },
    {
      name: 'masaustu',
      use: { ...ORTAK, viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    command: 'npx vite --port 5288 --strictPort --bypass-lock',
    env: { VITE_DENEME: '1' }, // testler gerçek veriye asla dokunmasın
    url: 'http://localhost:5288/ceren-ermis-yks-takip/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
