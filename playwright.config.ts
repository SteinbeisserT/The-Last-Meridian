import fs from 'node:fs';
import { chromium, defineConfig } from '@playwright/test';

const containerHeadless = '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell';
const defaultExec = chromium.executablePath();
const resolvedExecutable =
  !fs.existsSync(defaultExec) && fs.existsSync(containerHeadless)
    ? containerHeadless
    : undefined;

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    headless: true,
    launchOptions: resolvedExecutable ? { executablePath: resolvedExecutable } : undefined,
  },
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --host 127.0.0.1',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});

