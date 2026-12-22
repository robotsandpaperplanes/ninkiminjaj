import type { Preview } from '@storybook/react-vite';
import { Box, CssBaseline, ThemeProvider } from '@mui/material';
import { makeTheme } from '../src/theme';
import '../src/styles.css';

const themes = { dark: makeTheme(true), light: makeTheme(false) };
const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Цветовая тема',
      toolbar: { title: 'Тема', icon: 'paintbrush', dynamicTitle: true, items: [
        { value: 'dark', title: 'Тёмная' }, { value: 'light', title: 'Светлая' },
      ] },
    },
  },
  initialGlobals: { theme: 'dark' },
  parameters: {
    a11y: { test: 'error' },
    viewport: { options: {
      phone: { name: 'Телефон', styles: { width: '390px', height: '844px' } },
      tablet: { name: 'Планшет', styles: { width: '768px', height: '1024px' } },
      desktop: { name: 'Рабочий стол', styles: { width: '1440px', height: '1000px' } },
      wide: { name: 'Широкий экран', styles: { width: '1600px', height: '1000px' } },
    } },
    options: { storySort: { order: ['Навигация', 'Страницы', 'Данные', 'Диалоги', 'Поиск'] } },
    controls: { disable: true },
  },
  decorators: [
    (Story, { globals }) => <ThemeProvider theme={globals.theme === 'light' ? themes.light : themes.dark}>
      <CssBaseline />
      <Box sx={{ minWidth: 0 }}><Story /></Box>
    </ThemeProvider>,
  ],
};
export default preview;
