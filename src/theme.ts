import { createTheme } from '@mui/material/styles';
import { sharedPalettes, sharedSemanticColors } from './design-system/tokens/colors';
import { sharedTypography, typographyRoles } from './design-system/tokens/typography';
import { colorVariables } from './design-system/catalog';

declare module '@mui/material/styles' {
  interface Theme {
    foundation: {
      colors: ReturnType<typeof sharedSemanticColors>;
      typography: typeof typographyRoles;
    };
  }
  interface ThemeOptions { foundation?: Theme['foundation'] }
}

// Keep one factory and the established ThemeProvider for both applications.
export function makeTheme(dark: boolean, fontFamily = sharedTypography.fontFamily) {
  const mode = dark ? 'dark' : 'light';
  const palette = sharedPalettes[mode];
  const colors = sharedSemanticColors(mode);
  return createTheme({
    palette,
    foundation: { colors, typography: typographyRoles },
    shape: { borderRadius: 8 },
    typography: { ...sharedTypography, fontFamily },
    components: {
      MuiCssBaseline: { styleOverrides: theme => ({ ':root': colorVariables(theme) }) },
      MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { borderRadius: 4, minHeight: 36 } } },
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' }, outlined: { borderColor: colors.border.outlined } } },
      MuiDialog: { styleOverrides: { paper: { borderRadius: 10 } } },
      MuiChip: { styleOverrides: { root: { ...typographyRoles.chip, height: 24 } } },
      MuiTextField: {
        defaultProps: { size: 'small', slotProps: { inputLabel: { shrink: true } } },
        styleOverrides: {
          root: {
            // Keep the real, associated label in normal flow above the control.
            '& > .MuiInputLabel-root': {
              position: 'static', transform: 'none', transition: 'none',
              alignSelf: 'flex-start', maxWidth: '100%', marginBottom: 8,
              ...typographyRoles.label, whiteSpace: 'normal',
              pointerEvents: 'auto',
            },
            '& > .MuiOutlinedInput-root': {
              borderRadius: 4,
              backgroundColor: colors.surface.input,
              '& > .MuiOutlinedInput-notchedOutline': {
                top: 0,
                '& > legend': { display: 'none' },
              },
            },
            '& > .MuiFormHelperText-root': { marginLeft: 0, marginRight: 0 },
          },
        },
      },
      MuiTableCell: { styleOverrides: { root: { borderColor: palette.divider }, head: { ...typographyRoles.tableHeader, color: palette.text?.secondary }, body: typographyRoles.tableCell } },
      MuiTooltip: { defaultProps: { arrow: true } },
    },
  });
}
