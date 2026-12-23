import { addons } from 'storybook/manager-api';
import { themes } from 'storybook/theming';

addons.setConfig({
  theme: { ...themes.light, brandTitle: 'MTS Link Admin UI' },
  sidebar: { showRoots: false },
});
