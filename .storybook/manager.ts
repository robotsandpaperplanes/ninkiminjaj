import { addons } from 'storybook/manager-api';
import { themes } from 'storybook/theming';
import { storybookFontFamily } from './typography';

addons.setConfig({
  theme: { ...themes.dark, fontBase: storybookFontFamily, brandTitle: 'Admin UI' },
  sidebar: { showRoots: false },
});
