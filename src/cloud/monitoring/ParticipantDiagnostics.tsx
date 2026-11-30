import { useId, useRef, useState, type ReactNode } from 'react';
import { Alert, Box, DialogTitle, Divider, IconButton, List, ListItemButton, Stack, Tab, Tabs, Tooltip, Typography, useMediaQuery } from '@mui/material';
import { CloseOutlined } from '@mui/icons-material';
import { Dialog } from '../../app/ModeVisibility';
import DiagnosticChart from './DiagnosticChart';
import { durationLabel, participantDuration, rttStats, timeLabel, type MediaDirection, type MonitoringEvent, type MonitoringParticipant, type MonitoringSession } from './model';

export function Metadata({ title, rows }: { title?: string; rows: [string, ReactNode][] }) {
  return <Box component="section" sx={{ minWidth: 0 }}>{title && <Typography component="h2" variant="subtitle1" sx={{ mb: 1.5 }}>{title}</Typography>}<Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: '180px minmax(0, 1fr)' }, columnGap: 2, rowGap: { xs: .5, sm: 1 }, '& dt': { color: 'text.secondary' }, '& dd': { m: 0, mb: { xs: 1, sm: 0 }, overflowWrap: 'anywhere' } }}>{rows.map(([label, value]) => <Box key={label} sx={{ display: 'contents' }}><Typography component="dt" variant="body2">{label}</Typography><Typography component="dd" variant="body2">{value ?? '—'}</Typography></Box>)}</Box></Box>;
}
function GeneralDiagnostics({ participant, session }: { participant: MonitoringParticipant; session: MonitoringSession }) {
  const stats = rttStats(session);
  const traffic = (value: { tcp: number; udp: number } | undefined) => value ? `${value.tcp.toLocaleString('ru-RU')} КиБ TCP · ${value.udp.toLocaleString('ru-RU')} КиБ UDP` : '—';
  return <Stack gap={3}>
    <Metadata title="Информация об участнике" rows={[
      ['ID участника', participant.id], ['Имя участника', participant.name], ['Имя на мероприятии', participant.displayName], ['Роль', participant.role], ['Сессии', participant.sessions.length], ['Время на встрече', durationLabel(participantDuration(participant))],
    ]} />
    <Box><DiagnosticChart title="RTT" unit="мс" series={session.rtt ? [session.rtt] : []} showUnstable />{stats && <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1, mt: 2 }}>{[['Минимум', `${stats.min} мс`], ['Максимум', `${stats.max} мс`], ['Среднее', `${stats.mean.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} мс`], ['Потери пакетов', stats.loss === null ? '—' : `${stats.loss.toLocaleString('ru-RU', { maximumFractionDigits: 2 })} %`]].map(([label, value]) => <Typography key={label} variant="body2"><Box component="span" sx={{ color: 'text.secondary' }}>{label}: </Box>{value}</Typography>)}</Box>}</Box>
    <Metadata title="Трафик" rows={[["Входящий", traffic(session.traffic?.incoming)], ["Исходящий", traffic(session.traffic?.outgoing)]]} />
    <Metadata title="Детали сессии" rows={[["ID сессии", session.id], ["Начало", timeLabel(session.start, true)], ["Завершение", timeLabel(session.end, true)], ["Длительность", durationLabel(session.duration)]]} />
    <Metadata title="Детали подключения" rows={[["Устройство", session.connection.device], ["ОС", session.connection.os], ["Клиент", session.connection.client], ["IP", session.connection.ip], ["IP внутренний", session.connection.internalIp], ["Локация", session.connection.location], ["Сеть", session.connection.network], ["Скорость", session.connection.speed === null ? null : `${session.connection.speed} Мбит/с`]]} />
    <Metadata title="Устройства" rows={[["Динамики", session.devices.speakers], ["Микрофон", session.devices.microphone], ["Камера", session.devices.camera]]} />
  </Stack>;
}
function MediaCharts({ title, data, incoming }: { title: string; data: MediaDirection | undefined; incoming: boolean }) {
  if (!data) return <Box><Typography component="h2" variant="subtitle1" sx={{ mb: 2 }}>{title}</Typography><Alert severity="info">Медиаданные для этой сессии недоступны</Alert></Box>;
  return <Stack gap={3}><Typography component="h2" variant="subtitle1">{title}</Typography><DiagnosticChart title={incoming ? 'Пакеты полученные' : 'Пакеты отправленные'} unit="пакетов/с" series={data.packets} /><DiagnosticChart title={incoming ? 'Байты полученные' : 'Байты отправленные'} unit="КиБ/с" series={data.bytes} /><DiagnosticChart title="Потери" unit="%" series={data.loss} /><DiagnosticChart title="Джиттер" unit="мс" series={data.jitter} /></Stack>;
}
export default function ParticipantDiagnostics({ event, participant, open, onClose }: { event: MonitoringEvent; participant: MonitoringParticipant; open: boolean; onClose: () => void }) {
  const fullscreen = useMediaQuery('(max-width:1024px)');
  const id = useId();
  const [sessionId, setSessionId] = useState(() => participant.sessions.at(-1)?.id);
  const [tab, setTab] = useState(0);
  const content = useRef<HTMLDivElement>(null);
  const sessions = [...participant.sessions].sort((a, b) => b.sequence - a.sequence);
  const session = sessions.find(item => item.id === sessionId) ?? sessions[0];
  const multiple = sessions.length > 1;
  return <Dialog open={open} onClose={onClose} fullScreen={fullscreen} fullWidth maxWidth={false} aria-labelledby={id} slotProps={{ paper: { sx: { width: fullscreen ? '100%' : 1040, maxWidth: fullscreen ? '100%' : 'calc(100% - 48px)', height: fullscreen ? '100dvh' : 'calc(100dvh - 80px)', maxHeight: fullscreen ? '100dvh' : 'calc(100dvh - 80px)', m: fullscreen ? 0 : '40px 24px', borderRadius: fullscreen ? 0 : undefined, overflow: 'hidden' } } }}>
    <DialogTitle id={id} sx={{ p: 3, pr: 8, flexShrink: 0, borderBottom: 1, borderColor: 'divider', overflowWrap: 'anywhere' }}>{participant.name} · {event.title}<Tooltip title="Закрыть"><IconButton aria-label="Закрыть диагностику" onClick={onClose} sx={{ position: 'absolute', right: 16, top: 16 }}><CloseOutlined /></IconButton></Tooltip></DialogTitle>
    <Box sx={{ display: 'flex', flex: 1, minHeight: 0, minWidth: 0, flexDirection: { xs: 'column', sm: 'row' } }}>
      {multiple && <Box component="nav" aria-label="Сессии участника" sx={{ width: { xs: '100%', sm: 152 }, flexShrink: 0, borderRight: { sm: 1 }, borderBottom: { xs: 1, sm: 0 }, borderColor: 'divider', overflow: 'auto', maxHeight: { xs: 110, sm: 'none' } }}><List dense sx={{ display: { xs: 'flex', sm: 'block' }, p: { xs: 1, sm: 0 }, py: 1 }}>{sessions.map(item => <ListItemButton key={item.id} selected={session?.id === item.id} aria-current={session?.id === item.id ? 'true' : undefined} onClick={() => { setSessionId(item.id); content.current?.scrollTo(0, 0); }} sx={{ gap: 1, py: 1.5, flexShrink: 0, whiteSpace: 'nowrap' }}>Сессия {item.sequence}{item.status === 'active' && <Box component="span" role="img" aria-label="Активная сессия" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'success.main' }} />}</ListItemButton>)}</List></Box>}
      <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1, minHeight: 0 }}>
        <Tabs value={tab} onChange={(_, value: number) => { setTab(value); content.current?.scrollTo(0, 0); }} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile aria-label="Диагностические показатели" sx={{ px: { xs: 1, sm: 3 }, borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}>{['Общее и сеть', 'Аудио', 'Видео', 'Презентер'].map((label, index) => <Tab key={label} id={`${id}-tab-${index}`} aria-controls={`${id}-panel-${index}`} label={label} />)}</Tabs>
        <Box ref={content} role="tabpanel" id={`${id}-panel-${tab}`} aria-labelledby={`${id}-tab-${tab}`} tabIndex={0} sx={{ p: { xs: 2, sm: 3 }, overflowY: 'auto', overflowX: 'hidden', minWidth: 0, flex: 1 }}>
          {!session ? <Alert severity="info">Сессии не найдены</Alert> : <Stack gap={3}>
            {session.status === 'active' ? <Alert severity="success">Показаны значения активной сессии #{session.sequence} на {timeLabel(new Date(Date.parse(session.start) + session.duration * 1000).toISOString())}.</Alert> : multiple && <Alert severity="info">Показаны значения завершённой сессии #{session.sequence}</Alert>}
            {tab === 0 ? <GeneralDiagnostics participant={participant} session={session} /> : tab === 3 ? <><Typography component="h2" variant="subtitle1">Презентер входящий</Typography><Alert severity="info">Данные демонстрации экрана недоступны</Alert><Divider /><Typography component="h2" variant="subtitle1">Презентер исходящий</Typography><Alert severity="info">Данные демонстрации экрана недоступны</Alert></> : <><MediaCharts title={tab === 1 ? 'Аудио входящее' : 'Видео входящее'} incoming data={(tab === 1 ? session.media.audio : session.media.video)?.incoming} /><Divider /><MediaCharts title={tab === 1 ? 'Аудио исходящее' : 'Видео исходящее'} incoming={false} data={(tab === 1 ? session.media.audio : session.media.video)?.outgoing} /></>}
          </Stack>}
        </Box>
      </Box>
    </Box>
  </Dialog>;
}
