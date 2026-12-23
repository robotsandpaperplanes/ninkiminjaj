import { Box, Stack, Typography, useTheme } from '@mui/material';
import type { Meta } from '@storybook/react-vite';

export default { title: 'Foundations/Colors', tags: ['autodocs'] } satisfies Meta;

function Palette() {
  const { palette } = useTheme();
  const colors = {
    'background.default': palette.background.default, 'background.paper': palette.background.paper,
    'text.primary': palette.text.primary, 'text.secondary': palette.text.secondary, divider: palette.divider,
    'primary.main': palette.primary.main, 'success.main': palette.success.main,
    'warning.main': palette.warning.main, 'error.main': palette.error.main,
  };
  return <Stack component="ul" gap={1} sx={{ listStyle: 'none', p: 0 }}>
    {Object.entries(colors).map(([name, value]) => <Stack component="li" key={name} direction="row" alignItems="center" gap={1}>
      <Box aria-hidden sx={{ width: 40, height: 24, bgcolor: name, border: 1, borderColor: 'divider' }} />
      <Typography>{name} · {value}</Typography>
    </Stack>)}
  </Stack>;
}
export const SemanticPalette = { name: 'Цвета темы', render: () => <Palette /> };
