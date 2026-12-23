import { Box, Stack, Typography, useTheme } from '@mui/material';
import type { Meta } from '@storybook/react-vite';

export default { title: 'Foundations/Spacing', tags: ['autodocs'] } satisfies Meta;

function SpacingScale() {
  const theme = useTheme();
  return <Stack component="ul" gap={1} sx={{ listStyle: 'none', p: 0 }}>
    {[0.5, 1, 1.5, 2, 3, 4, 5, 6].map(step => <Stack component="li" key={step} direction="row" alignItems="center" gap={1}>
      <Box aria-hidden sx={{ width: theme.spacing(step), height: 12, bgcolor: 'primary.main' }} />
      <Typography>{step} · {theme.spacing(step)}</Typography>
    </Stack>)}
  </Stack>;
}
export const Scale = { name: 'Шкала отступов', render: () => <SpacingScale /> };
