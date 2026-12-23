import { Stack, Typography } from '@mui/material';
import type { Meta } from '@storybook/react-vite';
import { typographyVariants } from '../../design-system/tokens/typography';

export default { title: 'Foundations/Typography', tags: ['autodocs'] } satisfies Meta;

export const Roboto = {
  name: 'Стили Roboto',
  render: () => <Stack gap={1}>
    {typographyVariants.map(variant => <Typography key={variant} variant={variant} component="p">{variant} · Управление организацией</Typography>)}
  </Stack>,
};
