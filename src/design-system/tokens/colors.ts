import type { PaletteOptions } from '@mui/material/styles';

export type ColorMode = 'light' | 'dark';

const sharedValues = { primaryLight: '#1565c0', white: '#ffffff', neutral200: '#e0e0e0', neutral700: '#444444' };

// The integrated applications already share these values. MUI supplies the
// unchanged secondary/info palettes, disabled states, contrast colors and shades.
export const sharedPalettes: Record<ColorMode, PaletteOptions> = {
  light: {
    mode: 'light',
    primary: { main: sharedValues.primaryLight },
    background: { default: sharedValues.white, paper: sharedValues.white },
    text: { primary: 'rgba(0, 0, 0, 0.87)', secondary: 'rgba(0, 0, 0, 0.54)' },
    divider: 'rgba(0, 0, 0, 0.12)',
    success: { main: '#2e7d32' },
    warning: { main: '#ed6c02' },
    error: { main: '#d32f2f' },
    action: { hover: 'rgba(0, 0, 0, 0.04)', selected: sharedValues.neutral200 },
  },
  dark: {
    mode: 'dark',
    primary: { main: '#90caf9' },
    background: { default: '#202020', paper: '#282828' },
    text: { primary: '#eeeeee', secondary: '#b5b5b5' },
    divider: sharedValues.neutral700,
    success: { main: '#65c98b' },
    warning: { main: '#ffad42' },
    error: { main: '#f4776b' },
    action: { hover: '#333333', selected: '#383838' },
  },
};

export function sharedSemanticColors(mode: ColorMode) {
  const palette = sharedPalettes[mode];
  return {
    border: { outlined: mode === 'dark' ? sharedValues.neutral700 : sharedValues.neutral200 },
    surface: { input: mode === 'dark' ? '#2e2e2e' : palette.background!.paper! },
    // Global focus and text selection were intentionally fixed across modes.
    interaction: { focus: sharedValues.primaryLight, selection: '#90caf966' },
  };
}
