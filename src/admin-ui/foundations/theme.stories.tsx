import { Alert, Button, Paper, Stack, TextField, Typography } from '@mui/material';
import type { Meta } from '@storybook/react-vite';

export default { title: 'Foundations/Theme', tags: ['autodocs'] } satisfies Meta;

export const Surfaces = {
  name: 'Поверхности и элементы управления',
  render: () => <Paper variant="outlined" sx={{ p: 3, maxWidth: 560 }}>
    <Stack gap={2}>
      <Typography variant="h4" component="h1">Настройки</Typography>
      <TextField label="Название организации" defaultValue="Демонстрационная организация" />
      <Alert severity="info">Пример оформления уведомления</Alert>
      <Stack direction="row" gap={1}><Button variant="contained">Сохранить</Button><Button disabled>Недоступно</Button></Stack>
    </Stack>
  </Paper>,
};
