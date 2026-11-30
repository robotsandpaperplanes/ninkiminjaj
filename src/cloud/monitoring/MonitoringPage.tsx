import { useMemo, useState, type ReactNode } from 'react';
import { Alert, Box, Button, Chip, IconButton, InputAdornment, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableSortLabel, Tooltip, Typography } from '@mui/material';
import { ArrowBackOutlined, SearchOutlined, StackedLineChartOutlined } from '@mui/icons-material';
import { TextField } from '../../app/ModeVisibility';
import { PageHeading } from '../../shared/admin-ui';
import type { Employee } from '../../employee-data';
import ParticipantDiagnostics, { Metadata } from './ParticipantDiagnostics';
import { createMonitoringEvents, durationLabel, filterMonitoringEvents, initialFilters, moscowDay, participantDuration, statusLabels, timeLabel, type MonitoringEvent } from './model';

function WideTable({ label, children, headers, widths }: { label: string; children: ReactNode; headers: ReactNode[]; widths: number[] }) {
  return <TableContainer component={Paper} variant="outlined" role="region" tabIndex={0} aria-label={`${label}: прокручиваемая таблица`} sx={{ width: '100%', maxWidth: '100%', overflowX: 'auto', maxHeight: 560 }}><Table stickyHeader size="small" aria-label={label} sx={{ minWidth: widths.reduce((sum, width) => sum + width, 0), '& td': { verticalAlign: 'top', py: 1.5 } }}><TableHead><TableRow>{headers.map((header, i) => <TableCell key={i} sx={{ minWidth: widths[i], whiteSpace: 'nowrap' }}>{header}</TableCell>)}</TableRow></TableHead><TableBody>{children}</TableBody></Table></TableContainer>;
}
function Search({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <TextField label={label} value={value} onChange={e => onChange(e.target.value)} slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchOutlined fontSize="small" /></InputAdornment> } }} sx={{ minWidth: 0, width: { xs: '100%', sm: 350 } }} />;
}
function EventStatus({ event }: { event: MonitoringEvent }) { return <Chip size="small" variant="outlined" color={event.status === 'active' ? 'success' : 'default'} label={statusLabels[event.status]} />; }
function participantCount(count: number) { return `${count} ${count % 100 >= 11 && count % 100 <= 14 ? 'участников' : count % 10 === 1 ? 'участник' : count % 10 >= 2 && count % 10 <= 4 ? 'участника' : 'участников'}`; }
export default function MonitoringPage({ employees, eventId, onEvent }: { employees: Employee[]; eventId?: string; onEvent: (id?: string) => void }) {
  const [today] = useState(moscowDay);
  const events = useMemo(() => createMonitoringEvents(employees, today), [employees, today]);
  const [filters, setFilters] = useState(initialFilters);
  const [sort, setSort] = useState<'title' | 'scheduled'>('scheduled');
  const [ascending, setAscending] = useState(false);
  const [participantQueries, setParticipantQueries] = useState<Record<string, string>>({});
  const [diagnostic, setDiagnostic] = useState<{ eventId: string; participantId: string } | null>(null);
  const event = events.find(item => item.id === eventId);
  const diagnosticEvent = events.find(item => item.id === diagnostic?.eventId);
  const diagnosticParticipant = diagnosticEvent?.participants.find(item => item.id === diagnostic?.participantId);
  const owners = [...new Map(events.map(item => [item.ownerId, item.owner])).entries()];
  const participants = [...new Map(events.flatMap(item => item.participants.map(p => [p.employeeId, p] as const))).values()];
  const rows = filterMonitoringEvents(events, filters, today).sort((a, b) => a[sort].localeCompare(b[sort], 'ru') * (ascending ? 1 : -1));
  const participantQuery = event ? participantQueries[event.id] ?? '' : '';
  const participantRows = event?.participants.filter(p => `${p.name} ${p.email}`.toLocaleLowerCase('ru').includes(participantQuery.trim().toLocaleLowerCase('ru'))) ?? [];
  const sortedHeader = (key: typeof sort, label: string) => <TableSortLabel active={sort === key} direction={sort === key && !ascending ? 'desc' : 'asc'} onClick={() => { setAscending(sort === key ? !ascending : true); setSort(key); }}>{label}</TableSortLabel>;
  const invalidDates = filters.period === 'custom' && !!filters.from && !!filters.to && filters.from > filters.to;
  return <Box sx={{ minWidth: 0, width: '100%' }}>
    {eventId ? <>
      <Button startIcon={<ArrowBackOutlined />} onClick={() => onEvent()} sx={{ mb: 2 }}>К мониторингу</Button>
      {!event ? <Alert severity="warning">Мероприятие не найдено</Alert> : <>
        <Typography color="text.secondary" variant="body2" sx={{ mb: 1 }}>Мониторинг качества мероприятия</Typography>
        <Box sx={{ overflowWrap: 'anywhere' }}><PageHeading title={event.title} /></Box>
        <Typography component="h2" variant="h6" sx={{ mb: 2 }}>Мероприятие #{event.id}</Typography>
        <Metadata rows={[["Владелец", event.owner], ["Начало", timeLabel(event.start, true)], ["Длительность", event.start ? durationLabel(event.duration) : '—'], ["Статус", <EventStatus event={event} />]]} />
        <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'stretch', sm: 'end' }} justifyContent="space-between" gap={2} sx={{ mt: 4, mb: 2 }}><Typography component="h2" variant="h6">{participantCount(event.participants.length)}</Typography><Search label="Имя участника или почта" value={participantQuery} onChange={value => setParticipantQueries(previous => ({ ...previous, [event.id]: value }))} /></Stack>
        <WideTable label="Участники мероприятия" headers={['Участник', 'Сессии', 'ОС', 'Клиент', 'Подключение', 'Выход', 'Время на встрече', 'Диагностика']} widths={[240, 85, 150, 280, 120, 110, 155, 100]}>
          {participantRows.map(participant => {
            const first = participant.sessions[0], latest = participant.sessions.at(-1);
            const aggregate = (key: 'os' | 'client') => { const values = [...new Set(participant.sessions.map(s => s.connection[key]))]; return values.length > 1 ? 'Разные' : values[0] ?? '—'; };
            return <TableRow key={participant.id} hover><TableCell><Typography variant="body2">{participant.name}</Typography><Typography variant="caption" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{participant.email}</Typography></TableCell><TableCell>{participant.sessions.length}</TableCell><TableCell>{aggregate('os')}</TableCell><TableCell>{aggregate('client')}</TableCell><TableCell sx={{ whiteSpace: 'nowrap' }}>{timeLabel(first?.start ?? null)}</TableCell><TableCell sx={{ whiteSpace: 'nowrap' }}>{timeLabel(latest?.end ?? null)}</TableCell><TableCell>{durationLabel(participantDuration(participant))}</TableCell><TableCell><Tooltip title="Диагностика участника"><IconButton aria-label={`Диагностика: ${participant.name}`} onClick={() => setDiagnostic({ eventId: event.id, participantId: participant.id })}><StackedLineChartOutlined /></IconButton></Tooltip></TableCell></TableRow>;
          })}
          {!participantRows.length && <TableRow><TableCell colSpan={8}>{event.participants.length ? 'Участники не найдены' : 'Участников пока нет'}</TableCell></TableRow>}
        </WideTable>
      </>}
    </> : <>
      <PageHeading title="Мониторинг" />
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'end', mb: 3 }}>
        <TextField select label="Период" value={filters.period} onChange={e => setFilters({ ...filters, period: e.target.value as typeof filters.period })} sx={{ width: { xs: '100%', sm: 170 } }}>{[['today', 'Сегодня'], ['week', 'Последние 7 дней'], ['all', 'За всё время'], ['custom', 'Выбрать даты']].map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}</TextField>
        {filters.period === 'custom' && <><TextField type="date" label="Дата начала" value={filters.from} onChange={e => setFilters({ ...filters, from: e.target.value })} error={invalidDates} sx={{ width: { xs: '100%', sm: 170 } }} /><TextField type="date" label="Дата окончания" value={filters.to} onChange={e => setFilters({ ...filters, to: e.target.value })} error={invalidDates} helperText={invalidDates ? 'Дата окончания раньше даты начала' : undefined} sx={{ width: { xs: '100%', sm: 170 } }} /></>}
        <TextField select slotProps={{ select: { displayEmpty: true } }} label="Владелец мероприятия" value={filters.owner} onChange={e => setFilters({ ...filters, owner: e.target.value })} sx={{ width: { xs: '100%', sm: 240 } }}><MenuItem value="">Все владельцы</MenuItem>{owners.map(([id, name]) => <MenuItem key={id} value={id}>{name}</MenuItem>)}</TextField>
        <TextField select slotProps={{ select: { displayEmpty: true } }} label="Участник" value={filters.participant} onChange={e => setFilters({ ...filters, participant: e.target.value })} sx={{ width: { xs: '100%', sm: 240 } }}><MenuItem value="">Все участники</MenuItem>{participants.map(p => <MenuItem key={p.employeeId} value={p.employeeId}>{p.name}</MenuItem>)}</TextField>
        <Search label="ID или название мероприятия" value={filters.query} onChange={query => setFilters({ ...filters, query })} />
        <Button onClick={() => setFilters(initialFilters())}>Сбросить фильтры</Button>
      </Box>
      <WideTable label="Мероприятия" headers={[sortedHeader('title', 'Мероприятие'), 'ID', 'Владелец', 'Участники', 'Статус', sortedHeader('scheduled', 'Начало'), 'Длительность']} widths={[290, 115, 210, 110, 120, 190, 140]}>
        {(invalidDates ? [] : rows).map(item => <TableRow key={item.id} hover onClick={() => onEvent(item.id)} sx={{ cursor: 'pointer' }}><TableCell><Button color="inherit" onClick={e => { e.stopPropagation(); onEvent(item.id); }} sx={{ p: 0, minHeight: 0, textAlign: 'left', justifyContent: 'flex-start', textTransform: 'none', fontWeight: 400 }}>{item.title}</Button></TableCell><TableCell>{item.id}</TableCell><TableCell>{item.owner}</TableCell><TableCell>{item.participants.length || '—'}</TableCell><TableCell><EventStatus event={item} /></TableCell><TableCell sx={{ whiteSpace: 'nowrap' }}>{timeLabel(item.start, true)}</TableCell><TableCell>{item.start ? durationLabel(item.duration) : '—'}</TableCell></TableRow>)}
        {(!rows.length || invalidDates) && <TableRow><TableCell colSpan={7}>Мероприятия не найдены. Измените параметры поиска.</TableCell></TableRow>}
      </WideTable>
    </>}
    {diagnosticEvent && diagnosticParticipant && <ParticipantDiagnostics key={`${diagnosticEvent.id}-${diagnosticParticipant.id}`} event={diagnosticEvent} participant={diagnosticParticipant} open={eventId === diagnosticEvent.id} onClose={() => setDiagnostic(null)} />}
  </Box>;
}
