import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  projects: [
    { name: 'escritorio', use: { ...devices['Desktop Chrome'] } },
    { name: 'móvil', use: { ...devices['Pixel 7'] } },
  ],
  use: { baseURL: 'http://localhost:3410', reducedMotion: 'reduce' },
  webServer: {
    command: 'pnpm exec next start -p 3410',
    url: 'http://localhost:3410',
    timeout: 120000,
  },
})
