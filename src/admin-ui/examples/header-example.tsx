import { useEffect, useId, useState } from 'react';
import { Alert, Box, Button, Divider, Drawer, ListItemButton, Stack, ThemeProvider, Typography, useTheme } from '@mui/material';
import SectionScenariosMenu from '../../SectionScenariosMenu';
import { makeTheme } from '../../theme';
import { AdminAppHeader, AdminHeaderSearchTrigger, GlobalSearch, type AdminAppHeaderProps, type AdminHeaderAppearance,
  type AdminHeaderBrand, type AdminMode, type SearchGroup } from '..';

export type HeaderStoryArgs = AdminAppHeaderProps & {
  brandType?: AdminHeaderBrand['type'];
  customLogoSrc?: string;
  customLogoAlt?: string;
  showMobileNavigation?: boolean;
  showLogoUpload?: boolean;
};

const themes = { dark: makeTheme(true), light: makeTheme(false) };
const organizationLabels = {
  cloud: 'Демонстрационная организация',
  'on-prem': 'Серверное администрирование',
  'on-prem-lab': 'Серверное администрирование',
};
const scenarioLabels = {
  cloud: ['Базовый сценарий', 'Управление организацией'],
  'on-prem': ['Аккаунты доступны', 'Данные временно недоступны'],
  'on-prem-lab': ['Обычная нагрузка', 'Неполные данные'],
};
const logoFormats = ['image/png', 'image/jpeg', 'image/svg+xml'];
const searchGroups: Record<AdminMode, readonly SearchGroup[]> = {
  cloud: [{ id: 'organization', label: 'Организация', results: [{ id: 'employees', title: 'Сотрудники' }] }],
  'on-prem': [{ id: 'server', label: 'Управление решением', results: [{ id: 'accounts', title: 'Аккаунты' }] }],
  'on-prem-lab': [{ id: 'system', label: 'Управление решением', results: [{ id: 'overview', title: 'Обзор системы' }] }],
};

function LogoUpload({ onFile, fallback, hasFile }: {
  onFile: (file: File | undefined) => void; fallback: boolean; hasFile: boolean;
}) {
  const [error, setError] = useState(false);
  return <Stack gap={1} alignItems="flex-start" sx={{ p: 2 }}>
    <Box component="label" sx={{ typography: 'body2' }}>
      Загрузить логотип
      <Box component="input" type="file" accept={logoFormats.join(',')} sx={{ display: 'block', mt: 1, maxWidth: '100%' }}
        onChange={event => {
          const file = event.currentTarget.files?.[0];
          if (!file) return;
          const accepted = logoFormats.includes(file.type);
          setError(!accepted);
          if (accepted) onFile(file);
          event.currentTarget.value = '';
        }} />
    </Box>
    {hasFile && <Button onClick={() => onFile(undefined)}>Убрать файл</Button>}
    {fallback && <Typography variant="body2" color="text.secondary">Загрузите логотип организации или укажите его адрес. Пока используется логотип МТС Линк.</Typography>}
    {error && <Alert severity="error">Выберите изображение PNG, JPEG или SVG.</Alert>}
  </Stack>;
}

// Props from Controls remain the inputs. Local state also makes the story portable to the test runner.
export function HeaderExample({
  brandType = 'mts-link', customLogoSrc, customLogoAlt, showMobileNavigation = true, showLogoUpload,
  mode: modeArg = 'cloud', appearance: appearanceArg, onModeChange, onAppearanceChange,
  onNotificationsClick, onAddEmployeeClick, onComponents, ...visibility
}: HeaderStoryArgs) {
  const outerTheme = useTheme();
  const requestedAppearance = appearanceArg ?? outerTheme.palette.mode;
  const [mode, setMode] = useState(modeArg);
  const [appearance, setAppearance] = useState(requestedAppearance);
  const [scenario, setScenario] = useState('0');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [overviewOpen, setOverviewOpen] = useState(visibility.systemOverview?.open ?? false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [logoFile, setLogoFile] = useState<File>();
  const [logoUrl, setLogoUrl] = useState('');
  const navigationId = useId();
  const overviewId = useId();
  const showOverview = !!visibility.showSystemOverview;
  const showSearch = visibility.showGlobalSearch ?? true;

  useEffect(() => { setMode(modeArg); setScenario('0'); }, [modeArg]);
  useEffect(() => { setAppearance(requestedAppearance); }, [requestedAppearance]);
  useEffect(() => { if (!showMobileNavigation) setMobileOpen(false); }, [showMobileNavigation]);
  useEffect(() => { if (!showOverview) setOverviewOpen(false); }, [showOverview]);
  useEffect(() => { if (!showSearch) setSearchOpen(false); }, [showSearch]);
  useEffect(() => { setLogoFile(undefined); }, [customLogoSrc]);
  useEffect(() => {
    if (!logoFile) { setLogoUrl(''); return; }
    const url = URL.createObjectURL(logoFile);
    setLogoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);

  const source = logoUrl || customLogoSrc;
  const brand: AdminHeaderBrand = brandType === 'corporate' ? { type: 'corporate', customLogoSrc: source, customLogoAlt } : { type: 'mts-link' };
  const labels = scenarioLabels[mode];
  const shortcut = typeof navigator !== 'undefined' && /Mac|iPad|iPhone/.test(navigator.platform) ? 'meta' : 'control';
  const term = query.trim().toLocaleLowerCase('ru');
  const groups = searchGroups[mode].map(group => ({ ...group,
    results: group.results.filter(result => result.title.toLocaleLowerCase('ru').includes(term)) }));

  function changeMode(next: AdminMode) {
    setMode(next);
    if (next !== mode) setScenario('0');
    onModeChange?.(next);
  }

  function changeAppearance(next: AdminHeaderAppearance) {
    setAppearance(next);
    onAppearanceChange?.(next);
  }

  return <ThemeProvider theme={themes[appearance]}>
    <Box sx={{ minWidth: 0, bgcolor: 'background.default', color: 'text.primary' }}>
      <AdminAppHeader {...visibility} brand={brand} appearance={appearance} mode={mode} onModeChange={changeMode}
        onAppearanceChange={changeAppearance} onComponents={onComponents && (() => { onComponents(); setNotice('Вы находитесь в Storybook'); })}
        mobileNavigation={showMobileNavigation ? { open: mobileOpen, controls: navigationId, onOpen: () => setMobileOpen(true) } : undefined}
        onNotificationsClick={() => { onNotificationsClick?.(); setNotice('Новых уведомлений нет'); }}
        onAddEmployeeClick={() => { onAddEmployeeClick?.(); setNotice('Выбрано действие «Добавить сотрудника»'); }}
        systemOverview={{ ...visibility.systemOverview, controls: overviewId, open: overviewOpen,
          onToggle: () => { setOverviewOpen(!overviewOpen); visibility.systemOverview?.onToggle(); } }}
        prototypeScenarios={<SectionScenariosMenu section={mode === 'cloud' ? 'Организация' : 'Серверное администрирование'}
          active={scenario} entries={labels.map((label, index) => ({ id: String(index), label }))}
          onSelect={id => { setScenario(id); setNotice(`Выбран сценарий «${labels[Number(id)]}»`); }} />}
        profile={visibility.profile ?? { menuContent: [<Box key="identity" sx={{ px: 2, py: 1 }}>
          <Typography variant="subtitle1">{mode === 'cloud' ? 'Администратор организации' : 'Администратор сервера'}</Typography>
          <Typography variant="caption" color="text.secondary">{organizationLabels[mode]}</Typography>
        </Box>, <Divider key="divider" />] }}
        search={<GlobalSearch open={searchOpen} onOpenChange={open => { setQuery(''); setSearchOpen(open); }}
          query={query} onQueryChange={setQuery} groups={groups} onSelect={result => setNotice(result.title)} shortcut={shortcut}
          renderTrigger={trigger => <AdminHeaderSearchTrigger {...trigger} />} />} />
      <Drawer open={showMobileNavigation && mobileOpen} onClose={() => setMobileOpen(false)}
        slotProps={{ paper: { id: navigationId, role: 'dialog', 'aria-label': 'Разделы администрирования', 'aria-modal': true } }}>
        {searchGroups[mode].flatMap(group => group.results).map(result => <ListItemButton key={result.id} component="button"
          onClick={() => { setMobileOpen(false); setNotice(result.title); }}>{result.title}</ListItemButton>)}
      </Drawer>
      {showLogoUpload && brandType === 'corporate' && <LogoUpload fallback={!source?.trim()} hasFile={!!logoFile} onFile={setLogoFile} />}
      <Box id={overviewId} hidden={!showOverview || !overviewOpen} sx={{ px: 2, py: 1 }}>
        <Typography>Обзор системы открыт</Typography>
      </Box>
      {notice && <Typography role="status" sx={{ px: 2, py: 1 }}>{notice}</Typography>}
    </Box>
  </ThemeProvider>;
}
