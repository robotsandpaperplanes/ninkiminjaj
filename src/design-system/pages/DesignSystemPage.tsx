import { useMemo, useState } from 'react';
import {
  Box, Button, Chip, IconButton, Paper, Snackbar, Stack, Tab, Tabs,
  ThemeProvider, ToggleButton, ToggleButtonGroup, Tooltip, Typography,
} from '@mui/material';
import { ArrowBackOutlined, ContentCopyOutlined } from '@mui/icons-material';
import { makeTheme } from '../../theme';
import { colorEntries, colorVariables } from '../catalog';
import { typographyVariants } from '../tokens/typography';
import type { ColorMode } from '../tokens/colors';

// Adding future sections only requires adding a section and its own panel here.
// Components and patterns deliberately have no placeholder gallery in this version.
const sections = [{ id: 'colors', label: 'Цвета' }, { id: 'typography', label: 'Типографика' }] as const;
type Section = typeof sections[number]['id'];

const variantUsage: Record<typeof typographyVariants[number], string> = {
  h1: 'Заголовок первого уровня MUI', h2: 'Заголовок второго уровня MUI', h3: 'Заголовок третьего уровня MUI',
  h4: 'Заголовки страниц', h5: 'Заголовок пятого уровня MUI', h6: 'Заголовки разделов и диалогов',
  subtitle1: 'Заголовки карточек', subtitle2: 'Подзаголовки MUI', body1: 'Основной текст',
  body2: 'Компактный и второстепенный текст', button: 'Текст кнопок', caption: 'Подписи', overline: 'Надстрочные подписи MUI',
};
const roleUsage = {
  label: ['Подпись поля ввода', 'body1'], tableHeader: ['Заголовок таблицы', 'body2'],
  tableCell: ['Ячейка таблицы', 'body2'], chip: ['Текст метки', 'body1'],
  navigationItem: ['Пункт навигации', 'body1'], navigationHeading: ['Заголовок навигации', 'body1'],
} as const;

export default function DesignSystemPage({ dark, onBack }: {
  dark: boolean; onBack: () => void;
}) {
  const [mode, setMode] = useState<ColorMode>(dark ? 'dark' : 'light');
  const [section, setSection] = useState<Section>('colors');
  const [notice, setNotice] = useState('');
  const theme = useMemo(() => makeTheme(mode === 'dark'), [mode]);
  const colors = useMemo(() => colorEntries(theme), [theme]);
  const categories = [...new Set(colors.map(token => token.category))];

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice('Скопировано: ' + value);
    } catch { setNotice('Не удалось скопировать. Выделите и скопируйте текст вручную.'); }
  }
  function copyButton(value: string, label: string) {
    return <Tooltip title={label}><IconButton size="small" aria-label={label} onClick={() => void copy(value)}><ContentCopyOutlined fontSize="small" /></IconButton></Tooltip>;
  }

  return <ThemeProvider theme={theme}>
    <Box data-design-system data-color-mode={mode} sx={{
      ...colorVariables(theme), bgcolor: 'background.default', color: 'text.primary',
      p: { xs: 2, sm: 3 }, border: 1, borderColor: 'divider', borderRadius: 2, minWidth: 0,
    }}>
      <Button startIcon={<ArrowBackOutlined />} onClick={onBack} sx={{ mb: 2 }}>К администрированию</Button>
      <Stack gap={1} sx={{ mb: 3 }}>
        <Stack direction="row" gap={1.5} alignItems="center" flexWrap="wrap">
          <Typography component="h1" variant="h4">Design System</Typography><Chip label="Для разработки" variant="outlined" size="small" />
        </Stack>
        <Typography variant="body2" color="text.secondary">Единые цвета, типографика и стили компонентов для всей системы. Предпросмотр не меняет оформление админ-панели.</Typography>
      </Stack>
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={3} sx={{ mb: 3 }}>
        <Stack gap={1}>
          <Typography id="ds-theme-label" variant="subtitle1">Тема предпросмотра</Typography>
          <ToggleButtonGroup exclusive size="small" value={mode} aria-labelledby="ds-theme-label" onChange={(_, value: ColorMode | null) => { if (value) setMode(value); }}>
            <ToggleButton value="light">Светлая</ToggleButton><ToggleButton value="dark">Тёмная</ToggleButton>
          </ToggleButtonGroup>
        </Stack>
      </Stack>
      <Tabs value={section} onChange={(_, value: Section) => setSection(value)} aria-label="Разделы дизайн-системы" sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}>
        {sections.map(item => <Tab key={item.id} value={item.id} id={`ds-tab-${item.id}`} aria-controls={`ds-panel-${item.id}`} label={item.label} />)}
      </Tabs>
      <Box role="tabpanel" id={`ds-panel-${section}`} aria-labelledby={`ds-tab-${section}`}>
        {section === 'colors' ? <Stack gap={3}>
          {categories.map(category => <Box component="section" key={category} aria-label={category}>
            <Typography component="h2" variant="h6" sx={{ mb: 1.5 }}>{category}</Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 1.5 }}>
              {colors.filter(token => token.category === category).map(token => <Paper variant="outlined" key={token.name} data-color-token={token.name} sx={{ p: 2, minWidth: 0 }}>
                <Stack direction="row" alignItems="center" gap={1.5}>
                  <Box aria-hidden="true" data-swatch={token.name} sx={{ width: 48, height: 48, flexShrink: 0, border: 1, borderColor: 'divider', borderRadius: 1, backgroundColor: token.value }} />
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Stack direction="row" alignItems="center"><Typography variant="subtitle1" sx={{ overflowWrap: 'anywhere', flex: 1 }}>{token.name}</Typography>{copyButton(token.name, `Скопировать имя токена ${token.name}`)}</Stack>
                    <Stack direction="row" alignItems="center"><Typography variant="body2" data-color-value sx={{ overflowWrap: 'anywhere', flex: 1 }}>{token.value}</Typography>{copyButton(token.value, `Скопировать значение ${token.name}`)}</Stack>
                  </Box>
                </Stack>
                <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 1, overflowWrap: 'anywhere' }}>{token.cssVariable}</Typography>
                <Typography variant="body2" color="text.secondary">{token.usage}</Typography>
              </Paper>)}
            </Box>
          </Box>)}
        </Stack> : <Stack gap={2}>
          {typographyVariants.map(variant => {
            const style = theme.typography[variant];
            return <Paper variant="outlined" key={variant} data-typography-token={variant} sx={{ p: 2, minWidth: 0 }}>
              <Stack direction="row" alignItems="center" gap={1}><Typography component="h2" variant="subtitle1">typography.{variant}</Typography>{copyButton(`typography.${variant}`, `Скопировать typography.${variant}`)}</Stack>
              <Typography variant="caption" color="text.secondary">{variantUsage[variant]}</Typography>
              <Box sx={{ overflowX: 'auto', py: 2 }}><Typography variant={variant} component="div" data-typography-sample={variant}>Съешь ещё этих мягких французских булок<br />MTS Link · Admin · 0123456789</Typography></Box>
              <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                Шрифт: {style.fontFamily} · Размер: {typeof style.fontSize === 'number' ? style.fontSize + 'px' : style.fontSize} · Насыщенность: {style.fontWeight} · Интерлиньяж: {style.lineHeight} · Межбуквенный интервал: {style.letterSpacing ?? 'normal'}
              </Typography>
            </Paper>;
          })}
          <Typography component="h2" variant="h6" sx={{ mt: 1 }}>Семантические стили</Typography>
          <Typography variant="body2" color="text.secondary">Существующие частичные стили поверх указанного варианта MUI. Остальные свойства наследуются.</Typography>
          {Object.entries(theme.foundation.typography).map(([name, style]) => {
            const [usage, variant] = roleUsage[name as keyof typeof roleUsage];
            const effective = { ...theme.typography[variant], ...style };
            return <Paper variant="outlined" key={name} data-typography-role={name} sx={{ p: 2 }}>
              <Stack direction="row" alignItems="center" gap={1}><Typography component="h3" variant="subtitle1" sx={{ overflowWrap: 'anywhere', minWidth: 0 }}>foundation.typography.{name}</Typography>{copyButton(`foundation.typography.${name}`, `Скопировать foundation.typography.${name}`)}</Stack>
              <Typography variant="caption" color="text.secondary">{usage} · MUI: {variant}</Typography>
              <Typography component="div" variant={variant} sx={{ ...style, py: 2 }}>Управление организацией · МТС Линк · Admin</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>Шрифт: {effective.fontFamily} · Размер: {effective.fontSize}px · Насыщенность: {effective.fontWeight} · Интерлиньяж: {effective.lineHeight} · Межбуквенный интервал: {effective.letterSpacing ?? 'normal'}</Typography>
            </Paper>;
          })}
        </Stack>}
      </Box>
      <Snackbar open={!!notice} autoHideDuration={3500} message={notice} onClose={() => setNotice('')} />
    </Box>
  </ThemeProvider>;
}
