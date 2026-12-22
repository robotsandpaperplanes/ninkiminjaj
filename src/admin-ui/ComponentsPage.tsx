import { useState } from 'react';
import { Box, Button, Chip, Divider, FormControl, InputLabel, List, ListItemButton, MenuItem, Paper, Select, Stack, Typography } from '@mui/material';
import { ArrowBackOutlined } from '@mui/icons-material';
import { allModes, catalog, families } from './examples/catalog';
import { ExampleViewport } from './examples/examples';

export default function ComponentsPage({ onBack }: { onBack: () => void }) {
  const [name, setName] = useState(catalog[0].name);
  const [variant, setVariant] = useState(Object.keys(catalog[0].variants)[0]);
  const [width, setWidth] = useState('full');
  const current = catalog.find(entry => entry.name === name) ?? catalog[0];
  const { Example } = current;

  function select(name: string) {
    const next = catalog.find(entry => entry.name === name);
    if (!next) return;
    setName(next.name);
    setVariant(Object.keys(next.variants)[0]);
  }

  return <Stack gap={3} data-admin-ui-catalog>
    <Stack direction="row" useFlexGap flexWrap="wrap" alignItems="center" justifyContent="space-between" gap={1}>
      <Typography variant="h4" component="h1">Компоненты</Typography>
      <Button startIcon={<ArrowBackOutlined />} onClick={onBack}>К администрированию</Button>
    </Stack>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '230px minmax(0, 1fr)' }, gap: { xs: 2, md: 4 } }}>
      <Paper component="nav" variant="outlined" aria-label="Каталог компонентов"
        sx={{ display: { xs: 'none', md: 'block' }, p: 1, alignSelf: 'start', position: 'sticky', top: 88 }}>
        {families.map(family => <List component="div" key={family} disablePadding sx={{ py: 0.5 }}>
          <Typography variant="overline" component="div" sx={{ px: 1.5, color: 'text.secondary' }}>{family}</Typography>
          {catalog.filter(entry => entry.family === family).map(entry => <ListItemButton component="button" type="button" key={entry.name}
            selected={entry.name === name} aria-current={entry.name === name ? 'true' : undefined}
            onClick={() => select(entry.name)} sx={{ width: '100%', borderRadius: 1, py: 0.5 }}>{entry.name}</ListItemButton>)}
        </List>)}
      </Paper>
      <FormControl size="small" sx={{ display: { md: 'none' } }}>
        <InputLabel id="admin-ui-component">Компонент</InputLabel>
        <Select labelId="admin-ui-component" label="Компонент" value={current.name} onChange={event => select(event.target.value)}>
          {families.flatMap(family => catalog.filter(entry => entry.family === family).map(entry =>
            <MenuItem key={entry.name} value={entry.name}>{entry.name}</MenuItem>))}
        </Select>
      </FormControl>
      <Stack gap={2.5} sx={{ minWidth: 0 }}>
        <Stack gap={1} alignItems="flex-start">
          <Typography variant="h5" component="h2">{current.name}</Typography>
          <Typography color="text.secondary">{current.purpose}</Typography>
          <Chip variant="outlined" label={current.extracted ? 'Общий компонент приложения' : 'Подготовлен к интеграции'} />
        </Stack>
        <Paper variant="outlined" sx={{ minWidth: 0 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} sx={{ p: 2 }}>
            <FormControl sx={{ minWidth: 185 }} size="small">
              <InputLabel id="admin-ui-variant">Вариант</InputLabel>
              <Select labelId="admin-ui-variant" label="Вариант" value={variant} onChange={event => setVariant(event.target.value)}>
                {Object.entries(current.variants).map(([id, label]) => <MenuItem key={id} value={id}>{label}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel id="admin-ui-preview-width">Ширина области</InputLabel>
              <Select labelId="admin-ui-preview-width" label="Ширина области" value={width} onChange={event => setWidth(event.target.value)}>
                <MenuItem value="full">Доступная</MenuItem><MenuItem value="narrow">До 390 px</MenuItem>
              </Select>
            </FormControl>
          </Stack>
          <Divider />
          <Box sx={{ p: 2, bgcolor: 'background.default', minWidth: 0 }}>
            <ExampleViewport narrow={width === 'narrow' || variant === 'narrow'}>
              <Example key={current.name + variant} variant={variant} />
            </ExampleViewport>
          </Box>
        </Paper>
        <Box component="section" aria-label="Сведения о компоненте" sx={{ display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: '1fr 1fr' }, gap: 2 }}>
          <Box><Typography component="h3" variant="subtitle1">Свойства</Typography>
            <Stack gap={0.5} sx={{ overflowWrap: 'anywhere' }}>
              {current.props.map(group => <Typography key={group} variant="body2" component="code">{group}</Typography>)}
            </Stack>
          </Box>
          <Box><Typography component="h3" variant="subtitle1">Режимы</Typography>
            <Typography variant="body2">{current.modes ?? allModes}</Typography>
            <Typography component="h3" variant="subtitle1" sx={{ mt: 1 }}>Адаптивность</Typography>
            <Typography variant="body2">{current.responsive}</Typography>
            <Typography component="h3" variant="subtitle1" sx={{ mt: 1 }}>Ограничения</Typography>
            <Typography variant="body2">{current.limitation}</Typography>
          </Box>
        </Box>
        <Box><Typography component="h3" variant="subtitle1">Пример использования</Typography>
          <Box component="pre" sx={{ overflowX: 'auto', bgcolor: 'background.paper', border: 1, borderColor: 'divider', borderRadius: 1, m: 0, mt: 1, p: 2 }}>
            <code>{current.snippet}</code>
          </Box>
        </Box>
        <Box component="section" aria-labelledby="admin-ui-candidates">
          <Typography id="admin-ui-candidates" component="h3" variant="subtitle1">Кандидаты на выделение</Typography>
          <Typography variant="body2" color="text.secondary">Заголовок страницы, путь к разделу, карточка записи, сведения о правах и детали события.</Typography>
        </Box>
      </Stack>
    </Box>
  </Stack>;
}
