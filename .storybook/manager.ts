import { addons } from 'storybook/manager-api';
import { themes } from 'storybook/theming';

addons.setConfig({
  theme: { ...themes.dark, brandTitle: 'Admin UI' },
  sidebar: { showRoots: false },
});
