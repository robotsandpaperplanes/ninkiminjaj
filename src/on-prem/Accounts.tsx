import ServerPageLayout from './ServerPageLayout';
import { useMemo, useState } from 'react';
import { Avatar, Box, Button, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TableSortLabel, TextField, Typography, Alert, Paper, InputAdornment, IconButton } from '@mui/material';
import { PersonAddOutlined, SearchOutlined, CloseOutlined } from '@mui/icons-material';
import { employeeInitials, employeeSeed, type Employee } from '../employee-data';
import { AdministrationDemo, AdministrationDialog, DataNotice, SettingValue, type DemoScenario } from './AdministrationShared';
import { accountRegistrationDate, accountsAvailable, findAccounts } from './accounts-model';

const date = (value: number) => new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Moscow' }).format(value);
export type AccountScenario = { value: DemoScenario; change: (scenario: DemoScenario) => void };
export default function Accounts({ resourceId, onCloseResource, accountScenario }: {
  resourceId?: string; onCloseResource?: () => void; accountScenario?: AccountScenario;
}) {
  const [query, setQuery] = useState('');
  const [descending, setDescending] = useState(true);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(12);
  const [localSelection, setSelected] = useState<Readonly<Employee> | null>(null);
  const [create, setCreate] = useState(false);
  const [localScenario, setLocalScenario] = useState<DemoScenario>('success');
  const scenario = accountScenario?.value ?? localScenario;
  const setScenario = accountScenario?.change ?? setLocalScenario;
  const rows = useMemo(() => findAccounts(query, descending), [query, descending]);
  const available = accountsAvailable(scenario);
  const linkedAccount: Readonly<Employee> | undefined = available && resourceId ? employeeSeed.find(employee => employee.id === resourceId) : undefined;
  const selected = linkedAccount ?? localSelection;
  return <ServerPageLayout title="Аккаунты" caption="Учётные записи серверной установки" actions={<Button variant="contained" startIcon={<PersonAddOutlined />} disabled={!available} onClick={() => setCreate(true)}>Добавить аккаунт</Button>}>
    <DataNotice scenario={scenario} />{scenario === 'error' && <Alert severity="error" sx={{ mb: 2 }}>Не удалось обновить список. Показаны исходные демонстрационные данные.</Alert>}{available && <><TextField placeholder="Поиск по имени или почте" slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchOutlined /></InputAdornment>, endAdornment: query ? <InputAdornment position="end"><IconButton aria-label="Очистить поиск" onClick={() => { setQuery(''); setPage(0); }} edge="end"><CloseOutlined /></IconButton></InputAdornment> : undefined }, htmlInput: { 'aria-label': 'Поиск по имени или почте' } }} value={query} onChange={event => { setQuery(event.target.value); setPage(0); }} sx={{ mb: 2, width: { xs: '100%', sm: 360 } }} />
    <TableContainer component={Paper} variant="outlined"><Table size="small" aria-label="Аккаунты" sx={{ minWidth: 800 }}><TableHead><TableRow><TableCell>Фамилия, имя</TableCell><TableCell>Электронная почта</TableCell><TableCell>Телефон</TableCell><TableCell sortDirection={descending ? 'desc' : 'asc'}><TableSortLabel active direction={descending ? 'desc' : 'asc'} onClick={() => { setDescending(!descending); setPage(0); }}>Дата регистрации</TableSortLabel></TableCell></TableRow></TableHead><TableBody>{rows.slice(page * size, (page + 1) * size).map(({ employee, registered }) => <TableRow key={employee.id} hover><TableCell><Stack direction="row" alignItems="center" gap={1}><Avatar src={employee.avatar} sx={{ width: 32, height: 32, fontSize: 13 }}>{employeeInitials(employee.name)}</Avatar><Button color="inherit" onClick={() => setSelected(employee)} sx={{ textAlign: 'left' }}>{employee.name}</Button></Stack></TableCell><TableCell>{employee.email}</TableCell><TableCell>Не указан</TableCell><TableCell>{date(registered)}</TableCell></TableRow>)}{!rows.length && <TableRow><TableCell colSpan={4}>Аккаунты не найдены</TableCell></TableRow>}</TableBody></Table></TableContainer>
    <Box sx={{ overflowX: 'auto' }}><TablePagination component="div" count={rows.length} page={page} rowsPerPage={size} rowsPerPageOptions={[12, 25, 50]} onPageChange={(_, value) => setPage(value)} onRowsPerPageChange={event => { setSize(Number(event.target.value)); setPage(0); }} labelRowsPerPage="Строк на странице" labelDisplayedRows={({ from, to, count }) => `${from}–${to} из ${count}`} getItemAriaLabel={type => type === 'next' ? 'Следующая страница' : 'Предыдущая страница'} /></Box><Typography variant="caption" color="text.secondary">Даты регистрации — демонстрационные. Имена и почта взяты из общего набора сотрудников; изменения Облака сюда не переносятся.</Typography></>}
    <AdministrationDialog title="Аккаунт" open={available && !!selected} onClose={() => { setSelected(null); if (linkedAccount) onCloseResource?.(); }}>{selected && <Stack gap={2}><SettingValue label="Фамилия, имя" value={selected.name} /><SettingValue label="Электронная почта" value={selected.email} /><SettingValue label="Телефон" value="Не указан" /><SettingValue label="Дата регистрации · демоданные, МСК" value={date(accountRegistrationDate(employeeSeed.findIndex(employee => employee.id === selected.id)))} />{Object.entries(selected.customFieldValues || {}).map(([key, value]) => <SettingValue key={key} label={key} value={value} />)}</Stack>}</AdministrationDialog>
    <AdministrationDialog title="Добавить аккаунт" open={create} onClose={() => setCreate(false)}><Alert severity="info">Форма создания аккаунта пока недоступна: в предоставленных материалах не определены поля и порядок создания. Требуется согласованный сценарий.</Alert></AdministrationDialog>
    <AdministrationDemo scenario={scenario} onChange={value => { setScenario(value); setSelected(null); setCreate(false); }} onReset={() => { setQuery(''); setPage(0); setSize(12); setDescending(true); setSelected(null); setCreate(false); setScenario('success'); }} />
  </ServerPageLayout>;
}
