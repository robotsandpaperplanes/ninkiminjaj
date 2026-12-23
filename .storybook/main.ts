import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: ['../src/admin-ui/**/*.mdx', '../src/admin-ui/**/*.stories.tsx'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-vitest'],
  staticDirs: ['../public', { from: './fonts', to: '/storybook-fonts' }],
  storySorts: [{ order: [
    'Introduction', 'Foundations', ['Theme', 'Typography', 'Colors', 'Spacing', 'Icons'],
    'Navigation', ['App Header', 'Sidebar', 'Breadcrumb'], 'Layout', ['Admin Page Layout', 'Page Header', 'Tabs'],
    'Search', 'Data Display', ['Data Table', 'Entity Summary'], 'Overlays', ['Details Drawer', 'Confirmation Dialog', 'Workflow Dialog'],
    'Access Management', 'Audit',
  ] }],
  tags: { regression: { defaultFilterSelection: 'exclude' } },
  docs: { defaultName: 'Документация' },
  typescript: { reactDocgen: 'react-docgen' },
  core: { disableTelemetry: true },
};
export default config;
