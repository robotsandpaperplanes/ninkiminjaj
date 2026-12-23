import { lazy, Suspense } from 'react';
import type { Preview } from '@storybook/react-vite';
import { Box, CssBaseline, ThemeProvider } from '@mui/material';
import { themes as storybookThemes } from 'storybook/theming';
import { colorVariables } from '../src/design-system/catalog';
import { makeTheme } from '../src/theme';
import '../src/styles.css';
import { storybookFontFamily } from './typography';

// Keep Docs blocks in the lazy Docs bundle so the renderer can resolve its MDX provider.
const ComponentDocs = lazy(() => import('./component-docs'));
const themes = { dark: makeTheme(true, storybookFontFamily), light: makeTheme(false, storybookFontFamily) };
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
    docs: { theme: { ...storybookThemes.dark, fontBase: storybookFontFamily },
      page: () => <Suspense fallback={null}><ComponentDocs /></Suspense>, canvas: { layout: 'fullscreen' } },
    backgrounds: { disable: true },
    a11y: { test: 'error' },
    viewport: { options: {
      compactPhone: { name: 'Компактный телефон', styles: { width: '320px', height: '720px' } },
      phone: { name: 'Телефон', styles: { width: '390px', height: '844px' } },
      tablet: { name: 'Планшет', styles: { width: '768px', height: '1024px' } },
      compactDesktop: { name: 'Малый рабочий стол', styles: { width: '1024px', height: '840px' } },
      laptop: { name: 'Ноутбук', styles: { width: '1280px', height: '900px' } },
      desktop: { name: 'Рабочий стол', styles: { width: '1440px', height: '1000px' } },
      wide: { name: 'Широкий экран', styles: { width: '1600px', height: '1000px' } },
      fullHd: { name: 'Full HD', styles: { width: '1920px', height: '1080px' } },
    } },
  },
  decorators: [
    (Story, { globals, viewMode, parameters }) => {
      const theme = globals.theme === 'light' ? themes.light : themes.dark;
      return <ThemeProvider theme={theme}>
        {viewMode === 'docs' ? (
          <Box sx={{ ...colorVariables(theme), minWidth: 0, typography: 'body1', bgcolor: 'background.default',
            color: 'text.primary', p: parameters.layout === 'fullscreen' ? 0 : 2 }}>
            <Story />
          </Box>
        ) : <>
          <CssBaseline />
          <Box sx={{ minWidth: 0 }}><Story /></Box>
        </>}
      </ThemeProvider>;
    },
  ],
};
export default preview;
