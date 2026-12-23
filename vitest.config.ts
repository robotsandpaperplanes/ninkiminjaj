import { fileURLToPath } from 'node:url';
import { defineConfig, mergeConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import vite from './vite.config';

export default mergeConfig(vite, defineConfig({
  optimizeDeps: { include: ['storybook/theming'] },
  plugins: [storybookTest({ configDir: fileURLToPath(new URL('./.storybook', import.meta.url)), storybookScript: 'npm run storybook' })],
  test: {
    name: 'admin-ui',
    browser: {
      enabled: true,
      headless: true,
      provider: playwright({ launchOptions: { channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL } }),
      instances: [{ browser: 'chromium' }],
    },
  },
}));
