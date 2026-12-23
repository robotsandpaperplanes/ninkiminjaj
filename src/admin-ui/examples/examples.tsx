import { useEffect, useState } from 'react';
import { Alert, Box, Button, Chip, IconButton, Paper, MenuItem, Stack, Tab, TextField, Typography, useTheme } from '@mui/material';
import { FlagOutlined, GroupsOutlined, MenuOutlined, PersonOutlineOutlined, SpaceDashboardOutlined } from '@mui/icons-material';
import ModeSwitch from '../../app/ModeSwitch';
import { AdminAppHeader, AdminDataTable, AdminPageLayout, AdminSidebar, AdminTabs, ConfirmationDialog, EntityDetailsDrawer, GlobalSearch,
  type AdminAppHeaderProps, type AdminSidebarProps, type GlobalSearchProps, type SearchGroup, type SearchResult, type TableSort } from '..';

type Mode = 'cloud' | 'server' | 'lab';

const modeText: Record<Mode, string> = { cloud: 'Облачное', server: 'Серверное', lab: 'Серверное (LAB)' };

export function LayoutExample({ variant, title, caption, withBreadcrumb, withActions, withTabs }: {
  variant: string; title?: string; caption?: string; withBreadcrumb?: boolean; withActions?: boolean; withTabs?: boolean;
}) {
  const [tab, setTab] = useState('main');
  const [action, setAction] = useState(false);
  const child = variant === 'child' || variant === 'narrow';
  return <AdminPageLayout
    title={title ?? (variant === 'narrow' ? 'Параметры сетевого подключения демонстрационной организации' :
      variant === 'server' || variant === 'lab' ? 'Сетевые настройки' : child ? 'Профиль сотрудника' : 'Сотрудники')}
    caption={caption ?? (variant === 'parent' ? 'Управление сотрудниками организации' : child ? 'Алексей Пример · alexey@example.test' : undefined)}
    breadcrumb={(withBreadcrumb ?? child) ? { label: 'Сотрудники', href: '#preview', onNavigate: () => setAction(true) } : undefined}
    actions={(withActions ?? variant !== 'server') && <Button variant="contained" onClick={() => setAction(true)}>Открыть настройки</Button>}
    tabs={(withTabs ?? variant !== 'parent') ? { value: tab, onChange: (_, next: string) => setTab(next),
      'aria-label': 'Разделы страницы', children: [<Tab key="main" value="main" label="Основное" />, <Tab key="history" value="history" label="История" />] } : undefined}>
    <Paper variant="outlined" sx={{ p: 2 }}><Typography>{tab === 'main' ? 'Основные сведения' : 'История изменений'}</Typography></Paper>
    {action && <Alert severity="info" sx={{ mt: 1 }} onClose={() => setAction(false)}>Действие выполнено в примере.</Alert>}
  </AdminPageLayout>;
}

export function TabsExample({ variant, label = 'Разделы настроек', keepMounted }: { variant: string; label?: string; keepMounted?: boolean }) {
  const [value, setValue] = useState('main');
  return <AdminTabs label={label} keepMounted={keepMounted} value={value} onChange={setValue} items={[
    { id: 'main', label: 'Основное', content: 'Основные сведения' },
    { id: 'history', label: 'История', content: 'История изменений' },
    { id: 'access', label: 'Права доступа', content: 'Параметры доступа', disabled: variant === 'disabled' },
    ...(variant === 'long' ? ['Уведомления', 'Сеть', 'Безопасность', 'Продукты'].map((label, index) => ({ id: 'more-' + index, label, content: label })) : []),
  ]} />;
}

const adminMode = { cloud: 'cloud', server: 'on-prem', lab: 'on-prem-lab' } as const;

export function HeaderExample({ variant, position, showActions = true }: {
  variant: string; position?: AdminAppHeaderProps['position']; showActions?: boolean;
}) {
  const theme = useTheme();
  const [mode, setMode] = useState(adminMode[variant as Mode]);
  const [action, setAction] = useState('');
  return <Stack gap={1}>
    <AdminAppHeader appearance={theme.palette.mode} position={position}
      modeControl={<ModeSwitch mode={mode} onChange={setMode} />}
      menuControl={<IconButton aria-label="Открыть меню" sx={{ display: { md: 'none' } }} onClick={() => setAction('Открыто меню')}><MenuOutlined /></IconButton>}
      search={mode !== 'on-prem' && <SearchExample key={mode} variant={mode === 'on-prem-lab' ? 'lab' : 'cloud'} />}
      actions={showActions && <>
        <IconButton aria-label="Уведомления" onClick={() => setAction('Новых уведомлений нет')}><FlagOutlined /></IconButton>
        {mode === 'on-prem-lab' && <IconButton aria-label="Обзор системы" onClick={() => setAction('Открыт обзор системы')}><SpaceDashboardOutlined /></IconButton>}
        <IconButton aria-label="Профиль" onClick={() => setAction('Открыт профиль')}><PersonOutlineOutlined /></IconButton>
      </>} />
    {action && <Typography role="status">{action}</Typography>}
  </Stack>;
}

export function SidebarExample({ variant, heading, initiallyExpanded = false }: {
  variant: string; heading?: string; initiallyExpanded?: boolean;
}) {
  const mode: Mode = variant === 'long' ? 'lab' : variant as Mode;
  const [active, setActive] = useState(mode === 'cloud' ? 'employees' : mode === 'lab' ? 'overview' : 'certificates');
  const [expandedIds, setExpanded] = useState<readonly string[]>(initiallyExpanded ? ['meetings'] : []);
  const item = (id: string, label: string) => ({ id, label, href: '#preview', onNavigate: () => setActive(id) });
  const groups: AdminSidebarProps['groups'] = [
    { id: 'workspace', label: mode === 'cloud' ? 'Организация' : 'Управление решением', items: mode === 'cloud' ? [
      { ...item('employees', 'Сотрудники'), icon: <GroupsOutlined fontSize="small" /> }, item('roles', 'Роли'), item('groups', 'Группы'),
    ] : [
      ...(mode === 'lab' ? [{ ...item('overview', 'Обзор системы'), icon: <SpaceDashboardOutlined fontSize="small" /> }] : []),
      item('accounts', 'Аккаунты'), item('network', 'Серверы и сеть'), item('certificates', 'Сертификаты'), item('license', 'Лицензия'),
    ] },
    { id: 'products', label: 'Продукты', items: [
      { id: 'meetings', label: 'Встречи и мероприятия', items: [item('meetings-settings', 'Управление функциональностью')] },
      ...(variant === 'long' ? ['Чаты', 'Доски', 'Диск', 'Почта', 'Календарь', 'Документы'].map((label, index) =>
        ({ id: 'product-' + index, label, items: [item('product-config-' + index, 'Настройки')] })) : []),
    ] },
  ];
  return <Paper variant="outlined" sx={{ display: 'flex', height: variant === 'long' ? 280 : 370, maxWidth: '100%', width: 'fit-content', overflow: 'hidden' }}>
    <AdminSidebar label="Разделы администрирования" heading={heading ?? modeText[mode]} width={mode === 'server' ? 'standard' : mode}
      groups={groups} activeId={active} expandedIds={expandedIds}
      onToggle={(id, expanded) => setExpanded(current => expanded ? [...current, id] : current.filter(value => value !== id))} />
  </Paper>;
}

const cloudSearch: readonly SearchGroup[] = [
  { id: 'people', label: 'Сотрудники', results: [
    { id: 'alexey', title: 'Алексей Пример', description: 'alexey@example.test' },
    { id: 'irina', title: 'Ирина Примерова', description: 'irina@example.test' },
  ] },
  { id: 'org', label: 'Организация', results: [{ id: 'roles', title: 'Роли' }] },
];

const labSearch: readonly SearchGroup[] = [
  { id: 'system', label: 'Управление решением', results: [
    { id: 'overview', title: 'Обзор системы' },
    { id: 'network', title: 'Сетевые настройки', description: 'Настройка FQDN' },
  ] },
];

export function SearchExample({ variant, initiallyOpen = false, shortcut, onResultSelect }: {
  variant: string; initiallyOpen?: boolean; shortcut?: GlobalSearchProps['shortcut']; onResultSelect?: (result: SearchResult) => void;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  const [query, setQuery] = useState(variant === 'empty' ? 'Без совпадений' : '');
  const [selected, setSelected] = useState('');
  const term = query.trim().toLocaleLowerCase('ru');
  const groups = (variant === 'initial' && !term ? [] : variant === 'lab' ? labSearch : cloudSearch).map(group => ({ ...group,
    results: group.results.filter(result => [result.title, result.description].some(text => text?.toLocaleLowerCase('ru').includes(term))),
  }));
  return <Stack alignItems="flex-start" gap={1}>
    <GlobalSearch open={open} onOpenChange={setOpen} query={query} onQueryChange={setQuery} groups={groups} shortcut={shortcut}
      onSelect={result => { setSelected(result.title); onResultSelect?.(result); }} loading={variant === 'loading'}
      error={variant === 'error' ? 'Поиск временно недоступен.' : undefined} />
    {selected && <Typography role="status">Выбрано — {selected}</Typography>}
  </Stack>;
}

const cloudRows = [
  { id: 'emp-01', name: 'Алексей Пример', detail: 'alexey@example.test' },
  { id: 'emp-02', name: 'Ирина Примерова', detail: 'irina@example.test' },
  { id: 'emp-03', name: 'Кирилл Примеров', detail: 'kirill@example.test' },
];
const serverRows = [
  { id: 'server-01', name: 'Узел 01', detail: 'node-01.example.test' },
  { id: 'server-02', name: 'Узел 02', detail: 'node-02.example.test' },
  { id: 'server-03', name: 'Узел 03', detail: 'node-03.example.test' },
];
const labRows = [
  { id: 'lab-01', name: 'Шаблон отчёта', detail: 'report.example.test' },
  { id: 'lab-02', name: 'Шаблон протокола', detail: 'minutes.example.test' },
];
type DemoRow = typeof cloudRows[number];

export function TableExample({ variant, label = 'Демонстрационные записи', minWidth, showFilter = true }: {
  variant: string; label?: string; minWidth?: number; showFilter?: boolean;
}) {
  const [query, setQuery] = useState(variant === 'no-results' ? 'Без совпадений' : '');
  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState('all');
  const [pageSize, setPageSize] = useState(2);
  const [sort, setSort] = useState<TableSort>();
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [action, setAction] = useState('');
  const [failed, setFailed] = useState(variant === 'error');
  const source = variant === 'server' || variant === 'read-only' ? serverRows : variant === 'lab' ? labRows : cloudRows;
  const records = (variant === 'empty' ? [] : source).filter(row =>
    (detail === 'all' || detail === row.id) && `${row.name} ${row.detail}`.toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru')));
  if (sort) records.sort((a, b) => a.name.localeCompare(b.name, 'ru') * (sort.direction === 'asc' ? 1 : -1));
  const readOnly = variant === 'read-only' || variant === 'server';
  return <Stack gap={1}>
    <AdminDataTable<DemoRow> label={label} minWidth={minWidth} rows={records.slice(page * pageSize, (page + 1) * pageSize)}
      rowId={row => row.id} columns={[
        { id: 'name', header: 'Название', cell: row => row.name, sortable: true },
        { id: 'detail', header: 'Сведения', cell: row => row.detail },
      ]} sort={sort} onSortChange={next => { setSort(next); setPage(0); }}
      filter={showFilter ? { value: query, onChange: value => { setQuery(value); setPage(0); } } : undefined}
      filters={variant === 'filtered' && <TextField select size="small" label="Запись" value={detail}
        onChange={event => { setDetail(event.target.value); setPage(0); }}>
        <MenuItem value="all">Все записи</MenuItem>
        {source.map(row => <MenuItem key={row.id} value={row.id}>{row.name}</MenuItem>)}
      </TextField>}
      pagination={{ page, pageSize, total: records.length, pageSizes: [2, 5], onPageChange: setPage,
        onPageSizeChange: size => { setPage(0); setPageSize(size); } }}
      selection={readOnly ? undefined : { selected, label: row => 'Выбрать — ' + row.name, onChange: setSelected }}
      rowActions={readOnly ? undefined : row => <Button aria-label={'Открыть — ' + row.name} onClick={() => setAction(row.name)}>Открыть</Button>}
      error={failed ? 'Не удалось получить записи.' : undefined} onRetry={() => setFailed(false)}
      loading={variant === 'loading'} />
    {action && <Typography role="status">Открыта запись — {action}</Typography>}
  </Stack>;
}

export function DrawerExample({ variant, title = 'Сведения о записи', initiallyOpen = false, withTabs = false }: {
  variant: string; title?: string; initiallyOpen?: boolean; withTabs?: boolean;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  const [tab, setTab] = useState('identity');
  const [saved, setSaved] = useState(variant === 'server' ? 'Демо-аккаунт' : variant === 'lab' ? 'Шаблон отчёта' : 'Демо-запись');
  const [draft, setDraft] = useState(saved);
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => {
      setSaved(draft);
      setConfirmed(true);
      setPending(false);
      setOpen(false);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [pending, draft]);
  const readOnly = variant === 'read-only' || variant === 'server';
  const identity = readOnly || pending ? <Typography>{saved}</Typography> :
    <TextField fullWidth label="Название записи" value={draft} onChange={event => setDraft(event.target.value)} />;
  return <Stack alignItems="flex-start" gap={1}>
    <Button variant="outlined" onClick={() => { setDraft(saved); setOpen(true); }}>Открыть сведения</Button>
    <EntityDetailsDrawer open={open} title={title} summary={<Chip label="Демонстрационные данные" sx={{ alignSelf: 'flex-start' }} />}
      sections={withTabs ? [] : [{ id: 'identity', title: 'Основное', content: identity }]}
      headerActions={withTabs && <IconButton aria-label="Показать историю" onClick={() => setTab('history')}><FlagOutlined /></IconButton>}
      tabs={withTabs ? { label: 'Разделы сведений', value: tab, onChange: setTab, items: [
        { id: 'identity', label: 'Основное', content: identity },
        { id: 'history', label: 'История', content: 'История изменений' },
      ] } : undefined}
      loading={variant === 'loading'} pending={pending} error={variant === 'error' ? 'Не удалось сохранить изменения.' : undefined}
      readOnly={readOnly} saveDisabled={!draft.trim()} onClose={() => setOpen(false)}
      onSave={() => {
        if (variant === 'pending') setPending(true);
        else { setSaved(draft); setOpen(false); setConfirmed(true); }
      }} />
    {confirmed && <Typography role="status">Сохранено — {saved}</Typography>}
  </Stack>;
}

export function DialogExample({ variant, title, confirmLabel, cancelLabel }: {
  variant: string; title?: string; confirmLabel?: string; cancelLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => {
      setSaved(true);
      setPending(false);
      setOpen(false);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [pending]);
  const destructive = variant === 'destructive' || variant === 'unsaved';
  return <Stack alignItems="flex-start" gap={1}>
    <Button variant="outlined" onClick={() => setOpen(true)}>Открыть подтверждение</Button>
    <ConfirmationDialog open={open} title={title ?? (variant === 'unsaved' ? 'Отменить изменения?' : destructive ? 'Удалить запись?' : 'Применить изменения?')}
      destructive={destructive} confirmLabel={confirmLabel ?? (variant === 'unsaved' ? 'Отменить изменения' : destructive ? 'Удалить' : 'Применить')}
      cancelLabel={cancelLabel ?? (variant === 'unsaved' ? 'Продолжить редактирование' : undefined)}
      pending={pending} error={variant === 'error' ? 'Не удалось применить изменения.' : undefined}
      onCancel={() => setOpen(false)} onConfirm={() => {
        if (variant === 'pending') setPending(true);
        else { setSaved(true); setOpen(false); }
      }}>
      <Typography>{destructive ? 'Изменения нельзя будет восстановить.' : 'Настройки будут применены к демонстрационной записи.'}</Typography>
    </ConfirmationDialog>
    {saved && <Typography role="status">Операция подтверждена</Typography>}
  </Stack>;
}

export function ExampleViewport({ narrow, children }: { narrow: boolean; children: React.ReactNode }) {
  return <Box id="preview" sx={{ minWidth: 0, width: '100%', maxWidth: narrow ? 390 : undefined }}>{children}</Box>;
}
