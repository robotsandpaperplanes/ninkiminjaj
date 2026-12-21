import AdminPageLayout from '../shared/AdminPageLayout';
import { useId, useState } from 'react';
import {
  Accordion, AccordionDetails, AccordionSummary, Box, Button, DialogContent, DialogTitle, IconButton, InputAdornment,
  Link, List, ListItem, MenuItem, Paper, Snackbar, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TableSortLabel, Typography,
} from '@mui/material';
import { CloseOutlined, ExpandMoreOutlined, InfoOutlined, SearchOutlined } from '@mui/icons-material';
import { Dialog, TextField } from '../app/ModeVisibility';
import { ChangesTable } from '../shared/ChangesTable';
import AuditDateRangePicker from './AuditDateRangePicker';
import { auditObject, cloudEventLabels, type CloudAuditEvent } from './role-audit';

const timeZone = 'Europe/Moscow';
export const auditDateFormat = new Intl.DateTimeFormat('ru-RU', { timeZone, dateStyle: 'short', timeStyle: 'medium' });
const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
export const auditSourceLabels = { sample: 'Пример', scenario: 'Сценарий' } as const;
const resultLabels = { success: 'Успешно' } as const;
const eventTypes = Object.entries(cloudEventLabels);
const initialFilters = { query: '', type: '', range: { from: '', to: '' } };
const pageSize = 10;
const employeePlural = new Intl.PluralRules('ru-RU');
const numberFormat = new Intl.NumberFormat('ru-RU');
const employeeLabels = { zero: 'сотрудников', one: 'сотрудник', two: 'сотрудника', few: 'сотрудника', many: 'сотрудников', other: 'сотрудника' };
const employeeCount = (count: number) => `${numberFormat.format(count)} ${employeeLabels[employeePlural.select(count)]}`;

function EmployeeList({ employees }: { employees: NonNullable<CloudAuditEvent['employees']> }) {
  const [page, setPage] = useState(0);
  return <>
    <List disablePadding aria-label="Затронутые сотрудники" sx={{ '& li + li': { borderTop: 1, borderColor: 'divider' } }}>
      {employees.slice(page * pageSize, (page + 1) * pageSize).map(employee =>
        <ListItem key={employee.id} sx={{ px: 2, py: 2 }}>
          <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{employee.name}</Typography>
        </ListItem>)}
    </List>
    {employees.length > pageSize && <AuditPagination count={employees.length} page={page} onPageChange={setPage} />}
  </>;
}

function AffectedEmployees({ employees }: { employees: NonNullable<CloudAuditEvent['employees']> }) {
  const summaryId = useId();
  const panelId = useId();
  return <Accordion variant="outlined" disableGutters
    slotProps={{ transition: { mountOnEnter: true, unmountOnExit: true } }}
    sx={{ '&&': { borderRadius: 1 }, '&::before': { display: 'none' } }}>
    <AccordionSummary id={summaryId} aria-controls={panelId} expandIcon={<ExpandMoreOutlined />}
      sx={{ px: 2, minHeight: 56 }}>
      <Typography variant="subtitle1" component="span">Затронутые сотрудники</Typography>
    </AccordionSummary>
    <AccordionDetails sx={{ p: 0, borderTop: 1, borderColor: 'divider' }}>
      <EmployeeList employees={employees} />
    </AccordionDetails>
  </Accordion>;
}

function AuditPagination({ count, page, onPageChange }: { count: number; page: number; onPageChange: (page: number) => void }) {
  return <TablePagination component="div" count={count} rowsPerPage={pageSize} rowsPerPageOptions={[pageSize]} page={page}
    onPageChange={(_, value) => onPageChange(value)} labelDisplayedRows={({ from, to, count }) => `${from}–${to} из ${count}`}
    getItemAriaLabel={type => type === 'next' ? 'Следующая страница' : 'Предыдущая страница'} />;
}

export function AuditDetailsContent({ event }: { event: CloudAuditEvent }) {
  const [copyNotice, setCopyNotice] = useState('');
  const details = [
    ['Дата и время (МСК)', auditDateFormat.format(new Date(event.at))],
    ['Инициатор', event.actor.name],
    ['Тип события', cloudEventLabels[event.type]],
    ['role' in event ? 'Роль' : 'Объект', auditObject(event).name],
    ...(event.employee ? [['Затронутый сотрудник', event.employee.name]] : []),
    ...(event.employees?.length ? [['Затронутые сотрудники', employeeCount(event.employees.length)]] : []),
    ['Результат', resultLabels[event.result]],
    ['Организация', event.organization],
    ...(event.source === 'interaction' ? [] : [['Источник', auditSourceLabels[event.source]]]),
  ];

  async function copyEventId() {
    try {
      await navigator.clipboard.writeText(event.id);
      setCopyNotice('ID события скопирован');
    } catch {
      setCopyNotice('Не удалось скопировать ID события');
    }
  }

  return <Stack gap={3}>
    <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'minmax(100px, 1fr) minmax(0, 2fr)', gap: '8px 16px' }}>
      {details.map(([label, value]) => <Box key={label} sx={{ display: 'contents' }}>
        <Typography component="dt" variant="body2" color="text.secondary">{label}</Typography>
        <Typography component="dd" variant="body2" sx={{ m: 0, overflowWrap: 'anywhere' }}>{value}</Typography>
      </Box>)}
      <Typography component="dt" variant="body2" color="text.secondary">ID события</Typography>
      <Box component="dd" sx={{ m: 0, minWidth: 0 }}>
        <Link component="button" type="button" variant="body2" underline="hover" aria-label="Скопировать ID события"
          onClick={() => void copyEventId()} sx={{ textAlign: 'left', overflowWrap: 'anywhere' }}>{event.id}</Link>
      </Box>
    </Box>
    {event.changes.length > 0 && <Stack gap={2}>
      <Typography component="h3" variant="subtitle1">Изменения</Typography>
      <ChangesTable rows={event.changes} showArrow />
    </Stack>}
    {!!event.employees?.length && <AffectedEmployees employees={event.employees} />}
    <Snackbar open={!!copyNotice} message={copyNotice} autoHideDuration={4500}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} onClose={() => setCopyNotice('')} />
  </Stack>;
}

function AuditDetails({ event, onClose }: { event: CloudAuditEvent | null; onClose: () => void }) {
  const titleId = useId();
  return <Dialog open={!!event} onClose={onClose} maxWidth={false} aria-labelledby={titleId} slotProps={{ paper: {
    sx: {
      m: { xs: 2, sm: 5 }, width: 800, maxWidth: 'calc(100% - 32px)', maxHeight: 'none',
      height: { xs: 'calc(100dvh - 32px)', sm: 'calc(100dvh - 80px)' },
    },
  } }}>
    <DialogTitle component="header" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2,
      flexShrink: 0, px: { xs: 2, sm: 3 }, py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
      <Typography id={titleId} component="h2" variant="h6">{event && cloudEventLabels[event.type]}</Typography>
      <IconButton autoFocus aria-label="Закрыть" onClick={onClose} sx={{ flexShrink: 0 }}><CloseOutlined /></IconButton>
    </DialogTitle>
    <DialogContent sx={{ minHeight: 0, px: { xs: 2, sm: 3 }, '&&': { py: 3 } }}>
      {event && <AuditDetailsContent key={event.id} event={event} />}
    </DialogContent>
  </Dialog>;
}

const primaryLine = { height: 28, display: 'flex', alignItems: 'center', minWidth: 0 } as const;

function MainLabel({ text }: { text: string }) {
  return <Box sx={primaryLine}><Typography variant="body2" noWrap title={text}>{text}</Typography></Box>;
}

export default function RoleAuditPage({ events, actorId, actorName, clearActor }: {
  events: readonly CloudAuditEvent[]; actorId?: string; actorName?: string; clearActor?: () => void;
}) {
  const [selected, setSelected] = useState<CloudAuditEvent | null>(null);
  const [filters, setFilters] = useState(initialFilters);
  const [ascending, setAscending] = useState(false);
  const [page, setPage] = useState(0);
  const { from, to } = filters.range;
  const query = filters.query.trim().toLocaleLowerCase('ru');
  const filtered = Boolean(query || filters.type || from || actorId);
  const rows = events.filter(event => {
    const day = from ? dayFormat.format(new Date(event.at)) : '';
    return (!actorId || event.actor.id === actorId) && (!filters.type || event.type === filters.type) && (!from || (day >= from && day <= to))
      && (!query || [auditObject(event).name, event.employee?.name, event.actor.name].some(name => name?.toLocaleLowerCase('ru').includes(query))
        || event.employees?.some(employee => employee.name.toLocaleLowerCase('ru').includes(query)));
  }).sort((a, b) => (Date.parse(a.at) - Date.parse(b.at)) * (ascending ? 1 : -1));
  const currentPage = Math.min(page, Math.max(0, Math.ceil(rows.length / pageSize) - 1));

  function changeFilter<K extends keyof typeof initialFilters>(key: K, value: typeof initialFilters[K]) {
    setFilters(previous => ({ ...previous, [key]: value }));
    setPage(0);
  }

  return <AdminPageLayout title="Журнал событий">
    <Stack gap={2} sx={{ minWidth: 0 }}>
      {actorId && <Typography variant="body2">Инициатор · {actorName ?? events.find(event => event.actor.id === actorId)?.actor.name ?? actorId}
        {' '}<Button size="small" onClick={clearActor}>Снять фильтр по инициатору</Button>
      </Typography>}
      <Box sx={{ display: 'grid', alignItems: 'end', gap: 1.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.4fr) repeat(2, minmax(0, 1fr))' } }}>
        <TextField size="small" label="Поиск" value={filters.query} onChange={e => changeFilter('query', e.target.value)}
          placeholder="Объект, сотрудник, инициатор" slotProps={{ inputLabel: { shrink: true }, input: { startAdornment: <InputAdornment position="start"><SearchOutlined fontSize="small" /></InputAdornment> } }} />
        <TextField select size="small" label="Тип события" value={filters.type} onChange={e => changeFilter('type', e.target.value)}
          slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}>
          <MenuItem value="">Все события</MenuItem>
          {eventTypes.map(([type, label]) => <MenuItem key={type} value={type}>{label}</MenuItem>)}
        </TextField>
        <AuditDateRangePicker value={filters.range} onChange={value => changeFilter('range', value)} />
      </Box>
      <Paper variant="outlined" sx={{ minWidth: 0 }}>
        <TableContainer tabIndex={0} role="region" aria-label="Таблица журнала событий">
          <Table aria-label="События управления доступом" sx={{ minWidth: 640, tableLayout: 'fixed' }}>
            <TableHead><TableRow>
              <TableCell sortDirection={ascending ? 'asc' : 'desc'} sx={{ width: 172 }}>
                <TableSortLabel active direction={ascending ? 'asc' : 'desc'} onClick={() => { setAscending(value => !value); setPage(0); }}>Дата и время</TableSortLabel>
              </TableCell>
              <TableCell sx={{ width: '20%' }}>Инициатор</TableCell>
              <TableCell sx={{ width: '28%' }}>Событие</TableCell>
              <TableCell>Объект</TableCell>
              <TableCell sx={{ width: 56, position: 'relative' }}>
                <Box component="span" sx={{ position: 'absolute', top: 0, left: 0, width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>Действия</Box>
              </TableCell>
            </TableRow></TableHead>
            <TableBody>{rows.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map(event => {
              const date = auditDateFormat.format(new Date(event.at));
              const eventLabel = cloudEventLabels[event.type];
              const name = auditObject(event).name;
              const bulk = event.employees?.length ? employeeCount(event.employees.length) : null;
              const object = bulk ?? event.employee?.name ?? name;
              return <TableRow key={event.id} hover onClick={() => setSelected(event)} sx={{ cursor: 'pointer' }}>
                <TableCell><MainLabel text={date} /></TableCell>
                <TableCell><MainLabel text={event.actor.name} /></TableCell>
                <TableCell><MainLabel text={eventLabel} /></TableCell>
                <TableCell>
                  {bulk ? <Box sx={primaryLine}>
                    <Link component="button" type="button" underline="hover" variant="body2" noWrap
                      aria-label={`${bulk} · ${name}`} onClick={e => { e.stopPropagation(); setSelected(event); }}>{bulk}</Link>
                  </Box> : <MainLabel text={object} />}
                </TableCell>
                <TableCell align="right" sx={{ px: 1.5 }}>
                  <IconButton size="small" sx={{ width: 28, height: 28 }} aria-label={`Сведения о событии «${eventLabel}» · ${object} · ${date}`}
                    onClick={e => { e.stopPropagation(); setSelected(event); }}><InfoOutlined fontSize="small" /></IconButton>
                </TableCell>
              </TableRow>;
            })}
            {!rows.length && <TableRow><TableCell colSpan={5}>
              <Stack alignItems="flex-start" gap={1} sx={{ py: 2 }}>
                <Typography variant="body2" color="text.secondary">{events.length && filtered ? 'По заданным условиям ничего не найдено' : 'В журнале пока нет событий'}</Typography>
                {filtered && <Button size="small" onClick={() => { setFilters(initialFilters); setPage(0); if (actorId) clearActor?.(); }}>Сбросить фильтры</Button>}
              </Stack>
            </TableCell></TableRow>}
            </TableBody>
          </Table>
        </TableContainer>
        <AuditPagination count={rows.length} page={currentPage} onPageChange={setPage} />
      </Paper>
    </Stack>
    <AuditDetails event={selected} onClose={() => setSelected(null)} />
  </AdminPageLayout>;
}
