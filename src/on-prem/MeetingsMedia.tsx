import ServerPageLayout from './ServerPageLayout';
import { productTableDensity } from './AdministrationShared';
import { TextField } from '../app/ModeVisibility';
import { useContext, useEffect, useState } from 'react';
import { Alert, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, LinearProgress, MenuItem, Paper, Stack, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { Acknowledgement, ChangesTable, DemoControls, FeatureVisible, useStoredState, Wizard } from './shared';
import { finishMedia, mediaError, mediaNodes, mediaSeed, startMedia, supportedProfiles, type MediaConfig, type MediaOperation, type MediaScenario } from './meetings-model';

const scenarios: [MediaScenario, string][] = [['success', 'Один внешний IP · успешное применение'], ['dual', 'Поддержка двух внешних IP'], ['partial', 'Частичный сбой медиа'], ['unavailable', 'Недоступный Odin-узел'], ['reduced', 'Ограниченный набор профилей']];
const resultLabel = { success: 'Применено и проверено', error: 'Ошибка применения · прежнее значение', unavailable: 'Узел недоступен · состояние не подтверждено' };
export default function MeetingsMedia() {
  const [s, set] = useStoredState('mts-link-on-prem-meetings-media-v1', mediaSeed, value => value);
  const visible = useContext(FeatureVisible);
  const [tab, setTab] = useState(0);
  const [kind, setKind] = useState<MediaOperation['kind'] | null>(null);
  const [draft, setDraft] = useState<MediaConfig>(s.confirmed);
  const [step, setStep] = useState(0);
  const [ack, setAck] = useState(false);
  const [report, setReport] = useState<string | null>(null);
  const op = s.operations[0];
  const running = op?.status === 'running';
  const unresolved = op?.status === 'partial';
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => set(state => finishMedia(state)), 200);
    return () => clearInterval(timer);
  }, [running, set]);
  const open = (type: MediaOperation['kind']) => { setKind(type); setDraft(structuredClone(s.confirmed)); setStep(0); setAck(false); };
  const error = kind ? mediaError(s, draft, kind) : '';
  const selected = s.operations.find(item => item.id === report);
  const rows = kind === 'quality' ? [{ label: 'Качество видео', before: s.confirmed.quality, after: draft.quality }] : kind === 'ips' ? [{ label: 'Внешние IP WebRTC', before: s.confirmed.ips.join(', '), after: draft.ips.join(', ') }, { label: 'Порт WebRTC', before: '1030', after: '1030 (без изменений)' }] : [{ label: 'Качество видео', before: 'См. текущие значения узлов', after: draft.quality }, { label: 'Внешние IP', before: 'См. текущие значения узлов', after: draft.ips.join(', ') }];
  function apply() {
    if (!kind || !ack || mediaError(s, draft, kind)) return;
    const next = startMedia(s, draft, kind);
    if (next === s) return;
    set(next); setKind(null); setReport(next.operations[0].id);
  }
  return <ServerPageLayout title="ВКС и медиа" caption="Медиаконфигурация Встреч"
    tabs={{
      value: tab, onChange: (_, value) => setTab(value), 'aria-label': 'Настройки медиа',
      children: [
        <Tab key="meetings-quality-tab" id="meetings-quality-tab" aria-controls="meetings-quality-panel" label="Качество видео" />,
        <Tab key="meetings-address-tab" id="meetings-address-tab" aria-controls="meetings-address-panel" label="Сетевые адреса" />,
      ],
    }}
    legacyTabs={{ sx: { mb: 3 } }}>
    {unresolved && <Alert severity="warning" sx={{ mb: 2 }} action={<Button color="inherit" onClick={() => open('restore')}>Восстановить конфигурацию</Button>}>Конфигурация применена частично. Общее текущее значение не подтверждено. Последняя полностью подтверждённая конфигурация сохранена; восстановление также требует проверки узлов.</Alert>}
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }} role="tabpanel" id={tab === 0 ? 'meetings-quality-panel' : 'meetings-address-panel'} aria-labelledby={tab === 0 ? 'meetings-quality-tab' : 'meetings-address-tab'}>
      <Stack gap={2}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" gap={2}><Typography variant="h6">{tab === 0 ? 'Качество видео ВКС' : 'Внешние IP WebRTC / Odin'}</Typography><Button variant="outlined" disabled={running || unresolved} onClick={() => open(tab === 0 ? 'quality' : 'ips')}>Изменить</Button></Stack>
        {tab === 0 ? <><Typography variant="h4">{unresolved ? 'Не подтверждено' : s.confirmed.quality}</Typography><Typography>Последнее подтверждённое качество: {s.confirmed.quality}</Typography><Typography color="text.secondary">Битрейт: нет согласованных данных</Typography><Stack direction="row" gap={1} flexWrap="wrap">{supportedProfiles(s.scenario).map(profile => <Chip key={profile} label={profile} variant={profile === s.confirmed.quality ? 'filled' : 'outlined'} />)}</Stack><Typography variant="body2">Максимальное качество системы — 720p. Доступный максимум этой демоконфигурации: {supportedProfiles(s.scenario).at(-1)}.</Typography></> : <><Typography>Последние подтверждённые внешние IP: {s.confirmed.ips.join(', ')}</Typography><Typography>Порт WebRTC: 1030 · изменяется только внешний адрес</Typography><Typography>Текущий режим: {s.confirmed.ips.length === 2 ? 'Два внешних IP' : 'Один внешний IP'}</Typography><Typography>Поддерживаемый режим: {s.dualSupported ? 'Один или два внешних IP' : 'Один внешний IP'}</Typography><Typography>Odin автоматически управляет внутренними точками прослушивания. Редактировать внутренние адреса здесь не требуется.</Typography></>}
        <Chip sx={{ alignSelf: 'flex-start' }} color={running ? 'info' : unresolved ? 'warning' : 'success'} label={running ? 'Применение' : unresolved ? 'Частичное применение' : 'Конфигурация подтверждена'} />
        <TableContainer><Table size="small" aria-label="Текущая конфигурация Odin" sx={productTableDensity}><TableHead><TableRow><TableCell>Узел / компонент</TableCell><TableCell>Качество</TableCell><TableCell>Внешние IP</TableCell><TableCell>Статус</TableCell></TableRow></TableHead><TableBody>{mediaNodes.map(id => <TableRow key={id}><TableCell>{id} · медиа</TableCell><TableCell>{s.nodes[id].quality}</TableCell><TableCell>{s.nodes[id].ips.join(', ')}</TableCell><TableCell>{op?.results[id] === 'unavailable' ? 'Недоступен · последнее известное значение' : op?.results[id] === 'error' ? 'Ошибка · прежнее значение' : 'Демоданные'}</TableCell></TableRow>)}</TableBody></Table></TableContainer>
        {!running && !unresolved && op?.status === 'success' && s.previousConfirmed?.quality !== s.confirmed.quality && <Button sx={{ alignSelf: 'flex-start' }} onClick={() => { open('quality'); const previous = s.previousConfirmed ?? mediaSeed().confirmed; setDraft({ ...structuredClone(s.confirmed), quality: previous.quality }); }}>Вернуть предыдущий подтверждённый профиль</Button>}
      </Stack>
    </Paper>
    {!!s.operations.length && <Box sx={{ mt: 3 }}><Typography variant="h6" sx={{ mb: 2 }}>Операции медиа</Typography><Stack gap={1}>{s.operations.map(item => <Paper variant="outlined" key={item.id} sx={{ p: 2 }}><Stack direction={{ xs: 'column', sm: 'row' }} gap={1} justifyContent="space-between"><Typography>{item.date} МСК · {item.kind === 'quality' ? 'Качество видео' : item.kind === 'ips' ? 'Внешние IP' : 'Восстановление'} · {item.status === 'success' ? 'Применено' : item.status === 'partial' ? 'Частичный результат' : 'Выполняется'}</Typography><Button onClick={() => setReport(item.id)}>Результаты</Button></Stack></Paper>)}</Stack></Box>}
    {kind && <Wizard title={kind === 'quality' ? 'Изменить качество видео' : kind === 'ips' ? 'Изменить внешние IP WebRTC' : 'Восстановить подтверждённую конфигурацию'} labels={['Настройка', 'Подтверждение', 'Результат']} step={step} nextLabel={step === 0 ? 'Продолжить' : 'Подтвердить и применить'} next={() => step === 0 ? setStep(1) : apply()} disabled={!!error || (step === 1 && !ack)} onBack={() => setStep(0)} onCancel={() => setKind(null)}>
      <Stack gap={2}>{step === 0 && (kind === 'quality' ? <TextField select fullWidth label="Новый профиль качества" value={draft.quality} onChange={event => setDraft({ ...draft, quality: event.target.value })}>{supportedProfiles(s.scenario).map(profile => <MenuItem key={profile} value={profile}>{profile}</MenuItem>)}</TextField> : kind === 'ips' ? <><TextField label="Основной внешний IPv4" value={draft.ips[0]} onChange={event => setDraft({ ...draft, ips: [event.target.value, ...draft.ips.slice(1)] })} helperText="Только адрес, без порта. Порт 1030 сохраняется." />{s.dualSupported && <FormControlLabel label="Добавить второй внешний IP" control={<Checkbox checked={draft.ips.length === 2} onChange={(_, checked) => setDraft({ ...draft, ips: checked ? [draft.ips[0], ''] : [draft.ips[0]] })} />} />}{draft.ips.length === 2 && <TextField label="Второй внешний IPv4" value={draft.ips[1]} onChange={event => setDraft({ ...draft, ips: [draft.ips[0], event.target.value] })} />}</> : <Typography>Все узлы будут приведены к последней полностью подтверждённой конфигурации.</Typography>)}
        {error && <Alert severity="warning">{error}</Alert>}
        {(step === 1 || kind === 'restore') && <ChangesTable rows={rows} />}
        {draft.ips.length === 2 && <Alert severity="info">Odin автоматически настроит приём на всех интерфейсах. Внутренние адреса отдельно не меняются.</Alert>}
        {step === 1 && <><Typography>Затронутые медиакомпоненты: {mediaNodes.join(', ')}.</Typography><Alert severity="warning">Применение перезапускает медиакомпоненты. Активные встречи могут прерваться. Выполняйте изменение в согласованное окно обслуживания.</Alert><Acknowledgement checked={ack} onChange={setAck}>Понимаю влияние на активные встречи и подтверждаю перезапуск</Acknowledgement></>}
      </Stack>
    </Wizard>}
    <Dialog open={!!selected && visible} onClose={() => setReport(null)} maxWidth={false} aria-labelledby="meetings-media-result" slotProps={{ paper: { sx: { width: 800, maxWidth: 'calc(100vw - 32px)', maxHeight: 'calc(100dvh - 80px)', my: '40px' } } }}><DialogTitle id="meetings-media-result">Результаты применения медиа</DialogTitle><DialogContent dividers>{selected && <Stack gap={2} aria-live="polite"><Alert severity={selected.status === 'running' ? 'info' : selected.status === 'success' ? 'success' : 'warning'}>{selected.status === 'running' ? 'Применяем и проверяем. Операция продолжится при закрытии окна.' : selected.status === 'success' ? 'Все узлы подтвердили конфигурацию.' : 'Частичный результат. Общее текущее значение не подтверждено.'}</Alert>{selected.status === 'running' && <LinearProgress />}<Typography>Запрошено: {selected.target.quality} · {selected.target.ips.join(', ')} · порт 1030</Typography>{mediaNodes.map(id => <Paper variant="outlined" sx={{ p: 2 }} key={id}><Typography>{id} · медиакомпонент</Typography><Typography>{selected.results[id] ? resultLabel[selected.results[id]] : 'Применение и проверка…'}</Typography>{selected.results[id] === 'success' && <Typography variant="body2">Проверенное значение этой операции: {selected.target.quality} · {selected.target.ips.join(', ')}</Typography>}</Paper>)}</Stack>}</DialogContent><DialogActions><Button onClick={() => setReport(null)}>Закрыть</Button></DialogActions></Dialog>
    <DemoControls scenario={s.scenario} scenarios={scenarios} disabled={running || !!kind} onChange={value => { setReport(null); set(state => value === 'reduced' || state.scenario === 'reduced' ? mediaSeed(value as MediaScenario) : { ...state, scenario: value as MediaScenario, dualSupported: state.dualSupported || value === 'dual' }); }} onReset={() => set(mediaSeed())} />
  </ServerPageLayout>;
}
