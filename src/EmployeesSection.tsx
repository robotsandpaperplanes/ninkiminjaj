import { Dialog, Menu, TextField } from './app/ModeVisibility';
import { useEffect, useId, useMemo, useRef, useState, type Dispatch, type FocusEvent, type SetStateAction } from 'react';
import { Alert, Box, Button, Checkbox, Chip, DialogActions, DialogContent, DialogTitle, Divider, IconButton, InputAdornment, MenuItem, Pagination, PaginationItem, Paper, Stack, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tabs, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { visuallyHidden } from '@mui/utils';
import { SearchOutlined, ReplayOutlined, ChevronLeft, ChevronRight, MoreVertOutlined } from '@mui/icons-material';
import EmployeeProfileDialog, { EmployeeAvatar } from './EmployeeProfileDialog';
import EmployeeProfileFieldsDialog from './EmployeeProfileFieldsDialog';
import { EmployeeSettingInput } from './EmployeeSettingsFields';
import { approveEmployee, createEmployeeDatabase, removeEmployees, saveEmployeeProfileField, type Employee, type EmployeeDatabase, type EmployeeSettings } from './employee-data';
import type { Group } from './data';
import { displayedEmployeeRoles, indexEmployeeRoles } from './employee-table-roles';

type Props = { database: EmployeeDatabase; roles: readonly Group[]; setDatabase: Dispatch<SetStateAction<EmployeeDatabase>>; notify: (value: string) => void; onOpenProfile?: (id: string) => void; onRemove?: (ids: readonly string[]) => void; onReset?: () => void; sectionActive?: boolean };
type EmployeeModal =
  | { kind: 'invite' | 'profile-fields' | 'reset' | 'tariff' }
  | { kind: 'remove'; ids: string[] }
  | { kind: 'employee-profile'; id: string };

const menuItemHeight = 40;
const menuHeight = 5 * menuItemHeight + 16;
const tariffWidth = 140;
const minRolesWidth = 260;
const additionalWidth = 204;
const approvalWidth = 144;
const employeeRank = { owner: 0, admin: 1, employee: 2, guest: 3 } as const;
const nameLineHeight = '24px';
const rowLabelCell = { verticalAlign: 'top', py: 1.75 } as const;

const pinnedCell = {
  position: 'sticky', zIndex: 1, bgcolor: 'background.paper',
  backgroundImage: 'linear-gradient(var(--employee-row-tint, transparent), var(--employee-row-tint, transparent))',
} as const;
const identityCell = { ...pinnedCell, left: 0, pl: { xs: 1, md: 2 }, pr: { xs: 1, md: 2 } } as const;
const actionsCell = { ...pinnedCell, right: 0, px: 0.5, textAlign: 'center' } as const;
const designationChip = { maxWidth: '100%', minHeight: 24, height: 'auto', '& .MuiChip-label': { whiteSpace: 'normal', py: 0.25 } } as const;

function updateScrollEdges(container: HTMLElement) {
  container.toggleAttribute('data-scroll-left', container.scrollLeft > 1);
  container.toggleAttribute('data-scroll-right', container.scrollWidth - container.clientWidth - container.scrollLeft > 1);
}

function revealMiddleControl(event: FocusEvent<HTMLTableRowElement>) {
  const row = event.currentTarget;
  const cell = event.target.closest('td');
  const identity = row.cells[0];
  const actions = row.cells[row.cells.length - 1];
  if (!cell || cell.parentElement !== row || cell === identity || cell === actions) return;
  const viewport = row.closest<HTMLElement>('.MuiTableContainer-root');
  if (!viewport) return;
  const target = event.target.getBoundingClientRect();
  const left = identity.getBoundingClientRect().right;
  const right = actions.getBoundingClientRect().left;
  // Native focus scrolling cannot see when a sticky cell covers a middle control.
  if (target.left < left) viewport.scrollLeft += target.left - left;
  else if (target.right > right) viewport.scrollLeft += target.right - right;
}

export default function EmployeesSection({ database, roles, setDatabase, notify, onOpenProfile, onRemove, onReset, sectionActive = true }: Props) {
  const [tab, setTab] = useState(0);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [selected, setSelected] = useState<string[]>([]);
  const [modal, setModal] = useState<EmployeeModal | null>(null);
  const [menu, setMenu] = useState<{ anchor: HTMLButtonElement; id: string; above: boolean } | null>(null);
  const menuId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const tableViewport = useRef<HTMLDivElement>(null);
  const roleIndex = useMemo(() => indexEmployeeRoles(roles), [roles]);
  const [draft, setDraft] = useState(database.settings);
  useEffect(() => {
    if (sectionActive) return;
    setModal(null);
    setMenu(null);
    setDraft(database.settings);
  }, [sectionActive, database.settings]);
  useEffect(() => {
    const container = tableViewport.current;
    if (!container) return;
    updateScrollEdges(container);
    const observer = new ResizeObserver(() => updateScrollEdges(container));
    observer.observe(container);
    const table = container.querySelector('table');
    if (table) observer.observe(table);
    return () => observer.disconnect();
  }, [tab]);
  useEffect(() => { setDraft(database.settings); }, [database.settings]);
  useEffect(() => { setSelected(ids => ids.filter(id => database.employees.some(e => e.id === id))); }, [database.employees]);
  const rows = database.employees.filter(e => e.status === (tab === 1 ? 'requested' : tab === 2 ? 'invited' : 'active')).filter(e => `${e.name} ${e.email}`.toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru')));
  const orderedRows = [...rows].sort((a, b) => employeeRank[a.role] - employeeRank[b.role]);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = orderedRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const selectable = pageRows.filter(e => e.role !== 'owner');
  const columnCount = tab === 1 ? 6 : 5;
  const middleWidth = tariffWidth + minRolesWidth + additionalWidth + (tab === 1 ? approvalWidth : 0);
  const menuEmployee = pageRows.find(employee => employee.id === menu?.id);
  const profile = modal?.kind === 'employee-profile' ? database.employees.find(e => e.id === modal.id) : undefined;
  useEffect(() => { if (page !== currentPage) { setPage(currentPage); setSelected([]); } }, [page, currentPage]);
  const count = (status: Employee['status']) => database.employees.filter(e => e.status === status).length;
  const dirty = JSON.stringify(draft) !== JSON.stringify(database.settings);
  const change = <K extends keyof EmployeeSettings>(key: K, value: EmployeeSettings[K]) => setDraft(previous => ({ ...previous, [key]: value }));

  function openMenu(anchor: HTMLButtonElement, id: string) {
    anchor.focus({ preventScroll: true });
    const { top, bottom } = anchor.getBoundingClientRect();
    const spaceBelow = window.innerHeight - bottom;
    setMenu({ anchor, id, above: spaceBelow < menuHeight + 16 && top > spaceBelow });
  }

  function showProfile(id: string) {
    setModal({ kind: 'employee-profile', id });
  }

  function toggleEmployee(id: string) {
    setSelected(ids => ids.includes(id) ? ids.filter(selectedId => selectedId !== id) : [...ids, id]);
  }

  function approveRequest(id: string) {
    setSelected(ids => ids.filter(selectedId => selectedId !== id));
    setDatabase(db => approveEmployee(db, id));
    notify('Запрос одобрен. Пользователь добавлен в сотрудники.');
  }

  function focusSearchIfTriggerDisappeared() {
    requestAnimationFrame(() => {
      if (document.activeElement === document.body) searchRef.current?.focus({ preventScroll: true });
    });
  }

  function confirmRemoval(ids: string[]) {
    setDatabase(db => removeEmployees(db, ids));
    onRemove?.(ids.filter(id => database.employees.some(employee => employee.id === id && employee.role !== 'owner')));
    setSelected(current => current.filter(id => !ids.includes(id)));
    setModal(null);
    focusSearchIfTriggerDisappeared();
    notify('Выбранные записи удалены');
  }

  function exportRows() {
    const cell = (s: string) => '"' + (/^[=+\-@\t\r]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"';
    const csv = '\ufeff' + [['Имя', 'Почта', 'Тариф', 'Роль', 'Статус'], ...rows.map(e => [e.name, e.email, e.tariff, e.role, e.status])].map(r => r.map(cell).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'employees.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <Box>
    <Stack direction={{ xs: 'column', lg: 'row' }} alignItems={{ lg: 'center' }} justifyContent="space-between" gap={2} sx={{ mb: 4 }}>
      <Typography variant="h4" component="h1">Сотрудники</Typography>
      <Stack direction="row" flexWrap="wrap" useFlexGap gap={1} sx={{ justifyContent: { sm: 'flex-end' }, '& .MuiButton-root': { textTransform: 'uppercase' } }}>
        <Button disabled={!selected.length || tab !== 0} onClick={() => setModal({ kind: 'tariff' })}>Изменить тариф</Button>
        <Button disabled={tab === 3 || !rows.length} onClick={exportRows}>Экспорт</Button>
        <Button onClick={() => setModal({ kind: 'profile-fields' })}>Настройки полей профиля</Button>
        <Button variant="contained" onClick={() => setModal({ kind: 'invite' })}>Добавить</Button>
      </Stack>
    </Stack>
    <Tabs value={tab} onChange={(_, value) => { setTab(value); setPage(1); setQuery(''); setSelected([]); }} variant="scrollable" scrollButtons="auto" aria-label="Разделы сотрудников" sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}>
      {['Все сотрудники', `Запросы на вступление · ${count('requested')}`, `Приглашения · ${count('invited')}`, 'Настройки'].map((label, i) => <Tab key={i} label={label} id={`employees-tab-${i}`} aria-controls={`employees-panel-${i}`} />)}
    </Tabs>
    <Box role="tabpanel" id={`employees-panel-${tab}`} aria-labelledby={`employees-tab-${tab}`}>
    {tab !== 3 ? <>
      {tab > 0 && <Alert severity="info" sx={{ mb: 2 }}>{tab === 1 ? 'Эти пользователи запросили вступление. Они станут сотрудниками после одобрения.' : 'Приглашения отправлены. Пользователи ещё не подтвердили вступление в организацию.'}</Alert>}
      <Stack direction="row" flexWrap="wrap" alignItems="center" gap={2} sx={{ mb: 2 }}>
        <TextField inputRef={searchRef} placeholder="Имя или email" value={query} onChange={e => { setQuery(e.target.value); setPage(1); setSelected([]); }} inputProps={{ 'aria-label': 'Поиск сотрудников' }} sx={{ width: { xs: '100%', sm: 400 } }} InputProps={{ startAdornment: <InputAdornment position="start"><SearchOutlined /></InputAdornment> }} />
        <Typography color="text.secondary">Найдено: {rows.length}</Typography>
        {!!selected.length && <><Typography>Выбрано: {selected.length}</Typography><Button color="error" onClick={() => setModal({ kind: 'remove', ids: selected })}>{tab === 1 ? 'Отклонить запросы' : tab === 2 ? 'Отменить приглашения' : 'Удалить из организации'}</Button></>}
      </Stack>
      <TableContainer component={Paper} variant="outlined" ref={tableViewport} role="region" tabIndex={0}
        aria-label="Прокручиваемая таблица сотрудников" onScroll={event => updateScrollEdges(event.currentTarget)}
        sx={{
          '--employee-identity-width': 'min(400pt, calc(100cqw - var(--employee-actions-width) - var(--employee-middle-visible-width)))',
          '--employee-actions-width': { xs: '48px', md: '56px' },
          '--employee-middle-visible-width': { xs: '56px', sm: '96px' },
          isolation: 'isolate', maxWidth: '100%', containerType: 'inline-size',
          '&[data-scroll-left] .employee-identity-cell': { boxShadow: theme => `3px 0 4px -2px ${theme.palette.divider}` },
          '&[data-scroll-right] .employee-actions-cell': { boxShadow: theme => `-3px 0 4px -2px ${theme.palette.divider}` },
        }}>
        <Table aria-label={tab === 0 ? 'Сотрудники организации' : tab === 1 ? 'Запросы на вступление' : 'Приглашения сотрудников'} sx={{
          tableLayout: 'fixed', borderCollapse: 'separate', borderSpacing: 0,
          minWidth: `calc(var(--employee-identity-width) + var(--employee-actions-width) + ${middleWidth}px)`,
        }}>
        <colgroup>
          <col style={{ width: 'var(--employee-identity-width)' }} />
          <col style={{ width: tariffWidth }} />
          <col />
          <col style={{ width: additionalWidth }} />
          {tab === 1 && <col style={{ width: approvalWidth }} />}
          <col style={{ width: 'var(--employee-actions-width)' }} />
        </colgroup>
        <TableHead><TableRow>
          <TableCell className="employee-identity-cell" sx={{ ...identityCell, py: 0.5 }}>
            <Stack direction="row" alignItems="center" gap={{ xs: 0.5, md: 1 }}>
              <Checkbox size="small" disabled={!selectable.length}
                checked={!!selectable.length && selectable.every(e => selected.includes(e.id))}
                indeterminate={selected.length > 0 && !selectable.every(e => selected.includes(e.id))}
                onChange={e => setSelected(e.target.checked ? selectable.map(p => p.id) : [])}
                slotProps={{ input: { 'aria-label': 'Выбрать всех на странице' } }} />
              Сотрудник
            </Stack>
          </TableCell>
          <TableCell>Тариф</TableCell><TableCell>Роли</TableCell><TableCell>Дополнительно</TableCell>
          {tab === 1 && <TableCell>Действие</TableCell>}
          <TableCell className="employee-actions-cell" sx={{ ...actionsCell, px: 0 }}>
            <Box component="span" sx={theme => ({ fontSize: { xs: 10, md: 11 }, [theme.breakpoints.down('sm')]: visuallyHidden })}>Действия</Box>
          </TableCell>
        </TableRow></TableHead>
        <TableBody>{pageRows.map(employee => <EmployeeRow key={employee.id} employee={employee} tab={tab}
          roles={displayedEmployeeRoles(employee, roleIndex)} selected={selected.includes(employee.id)}
          menuOpen={menuEmployee?.id === employee.id} menuId={menuId}
          openMenu={openMenu} openProfile={onOpenProfile ?? showProfile} toggle={toggleEmployee} approve={approveRequest} />)}
        {!rows.length && <TableRow><TableCell colSpan={columnCount} sx={{ p: 0 }}>
          <Box sx={{ position: 'sticky', left: 0, width: '100cqw', textAlign: 'center', py: 6 }}>
            <Typography>{query ? 'Ничего не найдено' : 'Список пуст'}</Typography>
            {query && <Button onClick={() => { setQuery(''); setPage(1); }}>Сбросить поиск</Button>}
          </Box>
        </TableCell></TableRow>}</TableBody>
      </Table></TableContainer>
      <Stack direction="row" flexWrap="wrap" alignItems="center" justifyContent="space-between" useFlexGap gap={2} sx={{ mt: 2 }}>
        <Stack direction="row" alignItems="center" gap={1.5}>
          <Typography component="label" htmlFor="employee-page-size" color="text.secondary">На странице</Typography>
          <TextField select value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); setSelected([]); }}
            SelectProps={{ native: true }} inputProps={{ id: 'employee-page-size', 'aria-label': 'Сотрудников на странице' }} sx={{ minWidth: 80 }}>
            {[12, 25, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}
          </TextField>
          <Typography color="text.secondary" aria-live="polite">{rows.length ? (currentPage - 1) * pageSize + 1 : 0}–{Math.min(currentPage * pageSize, rows.length)} из {rows.length}</Typography>
        </Stack>
        <Pagination count={pageCount} page={currentPage} color="primary" disabled={!rows.length} aria-label="Страницы сотрудников"
          onChange={(_, value) => { setPage(value); setSelected([]); }}
          getItemAriaLabel={(type, number) => type === 'page' ? `Страница ${number}` : type === 'previous' ? 'Предыдущая страница' : type === 'next' ? 'Следующая страница' : 'Пропущенные страницы'}
          renderItem={item => <PaginationItem {...item} slots={{ previous: PreviousPage, next: NextPage }} />} />
      </Stack>
    </> : <Box sx={{ maxWidth: 820 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>Настройки сотрудников по умолчанию</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>Сотрудники могут выставить настройки индивидуально.</Typography>
      <Paper variant="outlined" sx={{ p: 3 }}><Typography variant="h6" sx={{ mb: 1 }}>Запись мероприятия</Typography>
        <Stack gap={1}>
          <EmployeeSettingInput setting="autoRecord" value={draft.autoRecord} onChange={value => change('autoRecord', value === true)} />
          <EmployeeSettingInput setting="autoTranscript" value={draft.autoTranscript} onChange={value => change('autoTranscript', value === true)} />
          <EmployeeSettingInput setting="recordingAccess" value={draft.recordingAccess} onChange={value => change('recordingAccess', value as EmployeeSettings['recordingAccess'])} />
        </Stack>
        <Divider sx={{ my: 3 }} />
        <Typography variant="h6" sx={{ mb: 1 }}>Подключение к встрече</Typography>
        <Stack>
          <EmployeeSettingInput setting="camera" value={draft.camera} onChange={value => change('camera', value === true)} />
          <EmployeeSettingInput setting="microphone" value={draft.microphone} onChange={value => change('microphone', value === true)} />
        </Stack>
      </Paper><Stack direction="row" gap={1} sx={{ mt: 2 }}><Button variant="contained" disabled={!dirty} onClick={() => { setDatabase(db => ({ ...db, settings: { ...draft } })); notify('Настройки по умолчанию сохранены'); }}>Сохранить</Button><Button disabled={!dirty} onClick={() => setDraft(database.settings)}>Отмена</Button></Stack>
    </Box>}
    </Box>
    <Box sx={{ mt: 3 }}><Button size="small" color="inherit" startIcon={<ReplayOutlined />} onClick={() => setModal({ kind: 'reset' })}>Сбросить демоданные сотрудников</Button></Box>
    <Menu anchorEl={menu?.anchor} open={Boolean(menuEmployee)} onClose={() => setMenu(null)}
      anchorOrigin={{ vertical: menu?.above ? 'top' : 'bottom', horizontal: 'right' }}
      transformOrigin={{ vertical: menu?.above ? 'bottom' : 'top', horizontal: 'right' }}
      slotProps={{
        list: { id: menuId, 'aria-label': menuEmployee && `Действия: ${menuEmployee.name}` },
        paper: { sx: { minWidth: 240, '& .MuiMenuItem-root': { minHeight: menuItemHeight } } },
      }}>
      <MenuItem onClick={() => { if (menuEmployee) showProfile(menuEmployee.id); setMenu(null); }}>Настройки профиля</MenuItem>
      <MenuItem disabled>Активные сессии</MenuItem>
      <MenuItem disabled>Перенос данных</MenuItem>
      <MenuItem disabled>Изменить тариф</MenuItem>
      <MenuItem disabled={menuEmployee?.status !== 'active' || menuEmployee.role === 'owner'} sx={{ color: 'error.main' }}
        onClick={() => { if (menuEmployee) setModal({ kind: 'remove', ids: [menuEmployee.id] }); setMenu(null); }}>Исключить сотрудника</MenuItem>
    </Menu>
    {profile && <EmployeeProfileDialog key={profile.id} employee={profile} profileFields={database.profileFields} onClose={() => setModal(null)}
      isEmailTaken={email => database.employees.some(e => e.id !== profile.id && e.email.toLowerCase() === email.toLowerCase())}
      onSave={update => {
        setDatabase(db => ({ ...db, employees: db.employees.map(e => e.id === profile.id ? { ...e, ...update } : e) }));
        setModal(null);
        focusSearchIfTriggerDisappeared();
        notify('Профиль сотрудника сохранён');
      }} />}
    {modal?.kind === 'profile-fields' && <EmployeeProfileFieldsDialog fields={database.profileFields}
      onClose={() => setModal(null)} onSave={(field, editing) => setDatabase(db => saveEmployeeProfileField(db, field, editing))} />}
    {modal && modal.kind !== 'employee-profile' && modal.kind !== 'profile-fields' && <Dialog open onClose={() => setModal(null)} fullWidth maxWidth="sm" aria-labelledby="employee-modal-title"><DialogTitle id="employee-modal-title">{modal.kind === 'invite' ? 'Приглашение сотрудников' : modal.kind === 'reset' ? 'Сбросить демоданные сотрудников?' : modal.kind === 'tariff' ? 'Изменение тарифа' : tab === 1 ? 'Отклонить запросы?' : tab === 2 ? 'Отменить приглашения?' : 'Удалить выбранных сотрудников?'}</DialogTitle><DialogContent>
      <Typography>{modal.kind === 'invite' ? 'Это модальное окно приглашения сотрудников. Детализируем его в следующей итерации.' : modal.kind === 'tariff' ? 'Это модальное окно изменения тарифа выбранных сотрудников. Пока здесь демонстрационная заглушка.' : modal.kind === 'reset' ? 'Восстановятся исходный список, статусы и настройки сотрудников. Все изменения этого раздела будут отменены. Остальные разделы сохранятся.' : modal.kind === 'remove' ? `Будут удалены выбранные записи: ${modal.ids.length}. В прототипе их можно вернуть сбросом демоданных.` : null}</Typography>
      {modal.kind === 'remove' && modal.ids.length === 1 && <Typography sx={{ mt: 1 }}>{database.employees.find(e => e.id === modal.ids[0])?.name}</Typography>}
    </DialogContent><DialogActions sx={{ p: 2 }}><Button onClick={() => setModal(null)}>{modal.kind === 'reset' || modal.kind === 'remove' ? 'Отмена' : 'Закрыть'}</Button>{modal.kind === 'reset' && <Button color="error" onClick={() => { setDatabase(createEmployeeDatabase()); onReset?.(); setPage(1); setSelected([]); setQuery(''); setModal(null); notify('Исходная база сотрудников восстановлена'); }}>Сбросить</Button>}{modal.kind === 'remove' && <Button color="error" onClick={() => confirmRemoval(modal.ids)}>Подтвердить</Button>}</DialogActions></Dialog>}
  </Box>;
}

type RowActions = {
  openMenu: (anchor: HTMLButtonElement, id: string) => void;
  openProfile: (id: string) => void;
  toggle: (id: string) => void;
  approve: (id: string) => void;
  menuId: string;
};

const employeeDesignations = {
  owner: { label: 'Владелец', color: 'warning' },
  admin: { label: 'Админ', color: 'info' },
  guest: { label: 'Гость', color: 'default' },
} as const;

function EmployeeRow({ employee, roles, tab, selected, menuOpen, menuId, openMenu, openProfile, toggle, approve }: RowActions & {
  employee: Employee; tab: number; selected: boolean; menuOpen: boolean;
  roles: ReturnType<typeof displayedEmployeeRoles>;
}) {
  const profileButton = useRef<HTMLButtonElement>(null);
  const { id, name, role, email, tariff, status } = employee;
  const designation = role === 'employee' ? undefined : employeeDesignations[role];
  function showProfile() {
    profileButton.current?.focus({ preventScroll: true });
    openProfile(id);
  }

  return <TableRow hover selected={selected} onClick={showProfile} onFocus={revealMiddleControl} sx={theme => ({
    cursor: 'pointer',
    '&:hover': { '--employee-row-tint': theme.palette.action.hover },
    '&.Mui-selected': { '--employee-row-tint': alpha(theme.palette.primary.main, theme.palette.action.selectedOpacity) },
    '&.Mui-selected:hover': {
      '--employee-row-tint': alpha(theme.palette.primary.main, theme.palette.action.selectedOpacity + theme.palette.action.hoverOpacity),
    },
  })}>
    <TableCell className="employee-identity-cell" sx={{ ...identityCell, ...rowLabelCell }}>
      <Stack direction="row" gap={{ xs: 0.5, md: 1 }} alignItems="center">
        <Box onClick={event => event.stopPropagation()} sx={{ flexShrink: 0 }}>
          <Checkbox size="small" disabled={role === 'owner'} checked={selected} onChange={() => toggle(id)}
            slotProps={{ input: { 'aria-label': `Выбрать: ${name}` } }} />
        </Box>
        <EmployeeAvatar employee={employee} size={44} />
        <Tooltip title={<><div>{name}</div><div>{email}</div></>} describeChild>
          <Box sx={{ flex: 1, minWidth: 0, minHeight: 44 }}>
            <Box component="button" type="button" ref={profileButton} aria-label={`Открыть профиль: ${name}`}
              onClick={event => { event.stopPropagation(); showProfile(); }}
              sx={{
                display: 'block', maxWidth: '100%', font: 'inherit', fontSize: '1rem', color: 'inherit',
                bgcolor: 'transparent', border: 0, p: 0, textAlign: 'left', cursor: 'pointer',
                lineHeight: nameLineHeight, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              }}>
              {name}
            </Box>
            <Typography noWrap variant="body2" color="text.secondary">{email}</Typography>
          </Box>
        </Tooltip>
      </Stack>
    </TableCell>
    <TableCell sx={{ ...rowLabelCell, lineHeight: nameLineHeight, whiteSpace: 'nowrap' }}>{tariff}</TableCell>
    <TableCell sx={rowLabelCell}><EmployeeRoleChips roles={roles} /></TableCell>
    <TableCell sx={rowLabelCell}>
      <Stack direction="row" flexWrap="wrap" useFlexGap gap={0.5}>
        {designation && <Chip size="small" {...designation} sx={designationChip} />}
        {status === 'invited' && <Chip size="small" label="Ожидает подтверждения" sx={designationChip} />}
      </Stack>
    </TableCell>
    {tab === 1 && <TableCell sx={{ ...rowLabelCell, pt: 1 }}><Button onClick={event => { event.stopPropagation(); approve(id); }}>Одобрить</Button></TableCell>}
    <TableCell className="employee-actions-cell" sx={{ ...actionsCell, verticalAlign: 'top', pt: '11px' }}>
      <IconButton aria-label={`Действия: ${name}`} aria-haspopup="menu" aria-expanded={menuOpen}
        aria-controls={menuOpen ? menuId : undefined} size="small"
        onClick={event => { event.stopPropagation(); openMenu(event.currentTarget, id); }}
        sx={{ '&[aria-expanded="true"]': { bgcolor: 'action.selected' } }}>
        <MoreVertOutlined fontSize="small" />
      </IconButton>
    </TableCell>
  </TableRow>;
}

function EmployeeRoleChips({ roles }: { roles: ReturnType<typeof displayedEmployeeRoles> }) {
  const hidden = roles.slice(3);
  return <Stack direction="row" flexWrap="wrap" useFlexGap gap={0.5}>
    {roles.slice(0, 3).map(([id, label]) => (
      <Tooltip key={id} title={label}>
        <Chip size="small" variant="outlined" label={label} sx={{ maxWidth: '100%' }} />
      </Tooltip>
    ))}
    {hidden.length > 0 && <Tooltip describeChild title={
      <Box component="ul" sx={{ m: 0, pl: 2, overflowWrap: 'anywhere' }}>
        {hidden.map(([id, label]) => <li key={id}>{label}</li>)}
      </Box>
    }>
      <Chip component="button" type="button" size="small" variant="outlined" clickable label="···"
        aria-label={`Скрытые роли: ${hidden.length}`} onClick={event => event.stopPropagation()} />
    </Tooltip>}
  </Stack>;
}

function PreviousPage() { return <Stack direction="row" alignItems="center"><ChevronLeft /><Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>Назад</Box></Stack>; }
function NextPage() { return <Stack direction="row" alignItems="center"><Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>Далее</Box><ChevronRight /></Stack>; }
