import { Stack, Typography } from '@mui/material';
import type { Meta } from '@storybook/react-vite';
import { typographyVariants } from '../../design-system/tokens/typography';

export default { title: 'Foundations/Typography', tags: ['autodocs'] } satisfies Meta;

// Retain the original story ID for existing links.
export const Roboto = {
  name: 'Стили Inter',
  render: () => <Stack gap={1}>
    {typographyVariants.map(variant => <Typography key={variant} variant={variant} component="p">{variant} · Управление организацией</Typography>)}
    <Stack component="section" aria-label="Примеры алфавитов" gap={1} sx={{ mt: 2 }}>
      <Typography variant="h6" component="h2">Примеры алфавитов</Typography>
      <Typography>Сербская кириллица: <span lang="sr-Cyrl">Ђђ Јј Љљ Њњ Ћћ Џџ</span></Typography>
      <Typography>Сербская латиница: <span lang="sr-Latn">Čč Ćć Đđ Šš Žž</span></Typography>
      <Typography>Македонская кириллица: <span lang="mk">Ѓѓ Ќќ Ѕѕ</span></Typography>
      <Typography>Расширенная кириллица: <span lang="kk">Әә Ғғ Ққ Ңң Өө Ұұ Үү Һһ</span></Typography>
    </Stack>
  </Stack>,
};
