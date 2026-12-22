import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: ['../src/admin-ui/**/*.stories.tsx'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-vitest'],
  staticDirs: ['../public'],
  docs: { defaultName: 'Документация' },
  typescript: { reactDocgen: 'react-docgen' },
  core: { disableTelemetry: true },
};
export default config;
