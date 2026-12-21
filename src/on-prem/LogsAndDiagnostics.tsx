import ServerPageLayout from './ServerPageLayout';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, LinearProgress, Menu, MenuItem, Paper, Stack, Step, StepLabel, Stepper, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tabs, TextField, Typography } from '@mui/material';
import { DownloadOutlined, RefreshOutlined } from '@mui/icons-material';
import { DemoControls, FeatureVisible, useStoredState } from './shared';
import { checkTarget, checksFor, discoveredContainers, isVmUnavailable, measuredAt, missingExpectedContainers, scopeNames, vmIds, vms, type Scenario, type Scope, type VmId } from './logs-model';

type JobStatus = 'running' | 'ready' | 'partial' | 'failed';
type FileResult = { vm: VmId; status: 'ready' | 'unavailable' | 'truncated'; detail: string };
type Job = { id: string; date: string; scope: Scope; nodes: VmId[]; logs: boolean; period: '30m' | 'all'; status: JobStatus; files: FileResult[]; started: number; scenario: Scenario };
type State = { version: 1; tab: 0 | 1; scenario: Scenario; viewScope: Scope; packetScope: Scope; selected: VmId[]; vm: VmId; detail: 0 | 1 | 2; checkedAt: string | null; checkedScenario: Scenario | null; collecting: boolean; logs: boolean; period: '30m' | 'all'; jobs: Job[] };
const vmName = (id: VmId) => vms.find(vm => vm.id === id)!.name;
const seed = (): State => ({ version: 1, tab: 0, scenario: 'normal', viewScope: 'all', packetScope: 'all', selected: vmIds('all'), vm: 'meetings', detail: 0, checkedAt: null, checkedScenario: null, collecting: false, logs: true, period: '30m', jobs: [
  { id: 'LOG-0102', date: '25.11.2026, 15:12', scope: 'meetings', nodes: ['meetings', 'db'], logs: true, period: '30m', status: 'ready', files: [{ vm: 'meetings', status: 'ready', detail: 'Сбор завершён' }, { vm: 'db', status: 'ready', detail: 'Сбор завершён' }], started: 0, scenario: 'normal' },
  { id: 'LOG-0101', date: '21.11.2026, 10:06', scope: 'all', nodes: ['chats', 'meetings', 'db'], logs: true, period: 'all', status: 'partial', files: [{ vm: 'chats', status: 'ready', detail: 'Сбор завершён' }, { vm: 'meetings', status: 'truncated', detail: 'Логи усечены по лимиту объёма' }, { vm: 'db', status: 'unavailable', detail: 'ВМ недоступна' }], started: 0, scenario: 'limits' },
] });
function restore(value: State): State {
  if (!Array.isArray(value.jobs) || !Array.isArray(value.selected) || !vmIds('all').includes(value.vm)) return seed();
  return { ...seed(), ...value, collecting: false, checkedAt: value.checkedAt || null, jobs: value.jobs.map(job => job.status === 'running' ? finishJob(job) : job) };
}
function finishJob(job: Job): Job {
  const files: FileResult[] = job.nodes.map((vm, index) => isVmUnavailable(job.scenario, vm) ? { vm, status: 'unavailable', detail: 'ВМ недоступна; файл не сформирован' } : job.scenario === 'limits' && index === 0 ? { vm, status: 'truncated', detail: 'Логи усечены по демонстрационному лимиту объёма; доступные данные сохранены' } : { vm, status: 'ready', detail: 'Сбор завершён' });
  return { ...job, status: files.every(file => file.status === 'unavailable') ? 'failed' : files.some(file => file.status !== 'ready') ? 'partial' : 'ready', files };
}
function StatusChip({ status }: { status: JobStatus }) { return <Chip size="small" label={{ running: 'Формируется', ready: 'Готов', partial: 'Частично готов', failed: 'Ошибка' }[status]} color={status === 'ready' ? 'success' : status === 'failed' ? 'error' : status === 'partial' ? 'warning' : 'default'} variant={status === 'running' ? 'outlined' : 'filled'} />; }
function ScopeSelect({ value, onChange, label }: { value: Scope; onChange: (value: Scope) => void; label: string }) { return <TextField select size="small" label={label} value={value} onChange={event => onChange(event.target.value as Scope)} sx={{ minWidth: 240 }}>{(Object.keys(scopeNames) as Scope[]).map(id => <MenuItem key={id} value={id}>{scopeNames[id]}</MenuItem>)}</TextField>; }
function TableFrame({ children, label }: { children: React.ReactNode; label: string }) { return <TableContainer component={Paper} variant="outlined"><Table size="small" aria-label={label}>{children}</Table></TableContainer>; }
const workflowSteps = ['Настройка пакета', 'Подтверждение', 'Формирование', 'Результат'];
function JobReport({ job, expanded, onToggle, onDownload, now }: { job: Job; expanded: boolean; onToggle: () => void; onDownload: (file: FileResult) => void; now: number }) {
  const processed = job.status === 'running' ? Math.min(job.nodes.length, Math.floor((now - job.started) / 850)) : job.nodes.length;
  const available = job.files.filter(file => file.status !== 'unavailable');
  return <Stack gap={2} aria-live="polite">
    <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap"><StatusChip status={job.status} /><Typography variant="body2" color="text.secondary">{job.id} · {job.date} МСК</Typography></Stack>
    <Typography variant="body2">{scopeNames[job.scope]} · {job.nodes.length} ВМ · {job.logs ? job.period === 'all' ? 'все доступные логи' : 'логи за последние 30 минут' : 'без логов сервисов'}</Typography>
    {job.status === 'running' ? <Box><Typography variant="body2" sx={{ mb: 1 }}>Сбор данных: обработано {processed} из {job.nodes.length} ВМ</Typography><LinearProgress variant="determinate" value={processed / job.nodes.length * 100} /><Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>Текущий этап: {processed < job.nodes.length ? `сбор на ${vmName(job.nodes[processed])}` : 'подготовка результата'}. Операция продолжится после закрытия окна.</Typography></Box> : <Alert severity={job.status === 'ready' ? 'success' : job.status === 'failed' ? 'error' : 'warning'}>{job.status === 'ready' ? 'Файлы сформированы для всех выбранных ВМ.' : job.status === 'failed' ? 'Не удалось сформировать файлы.' : 'Часть данных отсутствует или усечена. Файлы доступных ВМ сохранены.'}</Alert>}
    <Button onClick={onToggle} sx={{ alignSelf: 'flex-start' }}>{expanded ? 'Скрыть подробности' : 'Подробнее'}</Button>
    {expanded && <TableFrame label="Результаты сбора по ВМ"><TableHead><TableRow><TableCell>ВМ</TableCell><TableCell>Статус сбора</TableCell><TableCell>Файл</TableCell></TableRow></TableHead><TableBody>{job.nodes.map((id, index) => { const file = job.files.find(item => item.vm === id); return <TableRow key={id}><TableCell>{vmName(id)}</TableCell><TableCell>{file?.detail || (index < processed ? 'Обработана, результат подготавливается' : index === processed ? 'Сбор выполняется' : 'Ожидает')}</TableCell><TableCell>{file && file.status !== 'unavailable' ? 'Доступен' : '—'}</TableCell></TableRow>; })}</TableBody></TableFrame>}
    {job.status !== 'running' && available.length > 0 && <Stack gap={1}><Typography variant="subtitle2">Файлы .hcr</Typography>{available.map(file => <Stack key={file.vm} direction="row" gap={1} alignItems="center" justifyContent="space-between" flexWrap="wrap"><Typography variant="body2">{vmName(file.vm)}{file.status === 'truncated' ? ' · данные усечены' : ''}</Typography><Button size="small" startIcon={<DownloadOutlined />} onClick={() => onDownload(file)}>Скачать демо-файл .hcr</Button></Stack>)}</Stack>}
    {job.status !== 'running' && <Typography variant="caption" color="text.secondary">Файлы отдельных ВМ в целевом решении анализируются специалистом в отдельном просмотрщике. Прототип не выполняет расшифровку и не отправляет данные автоматически.</Typography>}
  </Stack>;
}

export default function LogsAndDiagnostics({ notify }: { notify: (message: string) => void }) {
  const visible = useContext(FeatureVisible);
  const [s, set] = useStoredState('mts-link-on-prem-logs-v1', seed, restore);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogStep, setDialogStep] = useState(0);
  const [dialogJobId, setDialogJobId] = useState<string | null>(null);
  const [reportExpanded, setReportExpanded] = useState(false);
  const [downloadMenu, setDownloadMenu] = useState<{ anchor: HTMLElement; jobId: string } | null>(null);
  const [now, setNow] = useState(Date.now);
  const submitGuard = useRef(false);
  const [search, setSearch] = useState('');
  const update = (patch: Partial<State>) => set(previous => ({ ...previous, ...patch }));
  const viewIds = vmIds(s.viewScope);
  const packetIds = vmIds(s.packetScope);
  const current = vms.find(vm => vm.id === s.vm)!;
  const unavailable = !!s.checkedScenario && isVmUnavailable(s.checkedScenario, s.vm);
  const displayedChecks = checksFor(current, s.checkedScenario || 'normal');
  const checkedIds = s.checkedAt ? viewIds.filter(id => !isVmUnavailable(s.checkedScenario || 'normal', id)) : [];
  const discovered = checkedIds.flatMap(id => discoveredContainers(vms.find(vm => vm.id === id)!));
  const allChecks = checkedIds.flatMap(id => checksFor(vms.find(vm => vm.id === id)!, s.checkedScenario || 'normal'));
  const measuredChecks = allChecks.filter(check => check.result !== 'skipped');
  const passed = measuredChecks.filter(check => check.result === 'passed').length;
  const failed = measuredChecks.filter(check => check.result === 'failed').length;
  const skipped = allChecks.filter(check => check.result === 'skipped').length;
  const checksTotal = measuredChecks.length;
  const job = s.jobs.find(item => item.id === dialogJobId) || null;
  const active = s.jobs.some(item => item.status === 'running');
  useEffect(() => { if (!active) submitGuard.current = false; }, [active]);
  useEffect(() => {
    if (!s.collecting) return;
    const timer = window.setTimeout(() => set(previous => ({ ...previous, collecting: false, checkedAt: measuredAt(), checkedScenario: previous.scenario })), 850);
    return () => window.clearTimeout(timer);
  }, [s.collecting, set]);
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => { const time = Date.now(); setNow(time); set(previous => ({ ...previous, jobs: previous.jobs.map(item => item.status === 'running' && time - item.started > item.nodes.length * 850 + 300 ? finishJob(item) : item) })); }, 200);
    return () => window.clearInterval(timer);
  }, [active, set]);
  useEffect(() => { if (job && job.status !== 'running' && dialogStep === 2) setDialogStep(3); }, [job, dialogStep]);
  const filteredContainers = useMemo(() => discoveredContainers(current).filter(item => item.name.toLocaleLowerCase('ru').includes(search.toLocaleLowerCase('ru'))), [current, search]);
  function changeViewScope(scope: Scope) { update({ viewScope: scope, vm: vmIds(scope)[0], detail: 0, checkedAt: null, checkedScenario: null }); setSearch(''); }
  function changePacketScope(scope: Scope) { update({ packetScope: scope, selected: vmIds(scope) }); }
  function startJob() {
    if (!s.selected.length || active || submitGuard.current) return;
    submitGuard.current = true;
    const created: Job = { id: `LOG-${String(Date.now()).slice(-6)}`, date: measuredAt(), scope: s.packetScope, nodes: [...s.selected], logs: s.logs, period: s.period, status: 'running', files: [], started: Date.now(), scenario: s.scenario };
    update({ jobs: [created, ...s.jobs].slice(0, 12), tab: 1 }); setDialogJobId(created.id); setDialogStep(2); setReportExpanded(false); setNow(Date.now()); notify('Формирование диагностического пакета началось');
  }
  function download(item: Job, file: FileResult) {
    if (file.status === 'unavailable') return;
    // Opaque demo payload. The production encryption scheme is not approved or implemented here.
    const bytes = new Uint8Array(256); crypto.getRandomValues(bytes);
    const blob = new Blob([bytes], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `${item.id}-${vmName(file.vm)}-demo.hcr`; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Демо-файл .hcr скачан');
  }
  function openNew() { if (active) return; setDialogJobId(null); setDialogStep(0); setReportExpanded(false); setDialogOpen(true); }
  function openExisting(item: Job) { setDialogJobId(item.id); setDialogStep(item.status === 'running' ? 2 : 3); setReportExpanded(false); setDialogOpen(true); }
  return <ServerPageLayout title="Логи и диагностика" caption="Разовая проверка состояния инсталляции и формирование диагностических пакетов"
    tabs={{
      value: s.tab, onChange: (_, tab: 0 | 1) => update({ tab }), 'aria-label': 'Логи и диагностика',
      children: [
        <Tab key="Состояние системы" label="Состояние системы" />,
        <Tab key="Диагностические пакеты" label="Диагностические пакеты" />,
      ],
    }}
    legacyTabs={{ sx: { mb: 3, borderBottom: 1, borderColor: 'divider' } }}>
    {s.tab === 0 ? <Stack gap={3}>
      <Paper variant="outlined" sx={{ p: 2.5 }}><Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={2}><Box><Typography variant="h6">Состояние инсталляции</Typography><Typography variant="body2" color="text.secondary">{s.checkedAt ? `Проверено ${s.checkedAt} МСК` : 'Данные ещё не запрашивались'}</Typography></Box><Button variant="outlined" startIcon={<RefreshOutlined />} disabled={s.collecting} onClick={() => update({ collecting: true })}>Обновить данные</Button></Stack>
        {s.collecting && <LinearProgress sx={{ mt: 2 }} />}
        {s.checkedAt && <>
          <Stack direction="row" flexWrap="wrap" gap={2} sx={{ mt: 2 }}>
            {[[`${checkedIds.length} из ${viewIds.length}`, 'ВМ проверены'], [String(discovered.length), 'Контейнеров обнаружено'], [String(discovered.filter(item => item.state === 'Работает').length), 'Контейнеров запущено'], [String(discovered.filter(item => item.state === 'Остановлен').length), 'Контейнеров остановлено'], [`${checksTotal}: ${passed} пройдены, ${failed} не пройдены`, 'Проверок выполнено']].map(([value, label]) => <Paper key={label} variant="outlined" sx={{ p: 2, minWidth: 155, flex: 1 }}><Typography variant="h6">{value}</Typography><Typography variant="body2" color="text.secondary">{label}</Typography></Paper>)}
          </Stack>
          {skipped > 0 && <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>Не выполнено проверок: {skipped}. Причины указаны по ВМ.</Typography>}
          {checkedIds.length < viewIds.length && <Alert severity="warning" sx={{ mt: 2 }}>{checkedIds.length ? 'Часть ВМ не удалось проверить. Данные по доступным ВМ сохранены; общий результат инсталляции не подтверждён.' : 'Не удалось проверить ни одну ВМ. Показатели и проверки недоступны.'}</Alert>}
          {s.checkedScenario === 'unknown-config' && checkedIds.includes('chats') && <Alert severity="warning" sx={{ mt: 2 }}>Не удалось получить ожидаемый состав контейнеров из конфигурации установки. Проверка наличия неполная; отсутствие необязательных компонентов не считается неисправностью.</Alert>}
        </>}
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>Значения относятся только к моменту сбора. Исторические пики CPU и RAM не отображаются.</Typography>
      </Paper>
      <Paper variant="outlined" sx={{ p: 2.5 }}><Stack gap={2}><Typography variant="h6">Область диагностики</Typography><ScopeSelect label="Продукт или инсталляция" value={s.viewScope} onChange={changeViewScope} /><Typography variant="body2" color="text.secondary">Связанные ВМ: {viewIds.map(vmName).join(', ')}. Выделенная БД Встреч включена в область «Встречи».</Typography></Stack></Paper>
      <Paper variant="outlined" sx={{ p: 2.5 }}><Typography variant="h6" sx={{ mb: 1 }}>Виртуальные машины</Typography><Tabs value={s.vm} onChange={(_, vm: VmId) => { update({ vm, detail: 0 }); setSearch(''); }} variant="scrollable" scrollButtons="auto" aria-label="Виртуальные машины" sx={{ mb: 2 }}>{viewIds.map(id => <Tab key={id} value={id} label={vmName(id)} />)}</Tabs><Stack direction="row" justifyContent="space-between" flexWrap="wrap" gap={1}><Box><Typography variant="subtitle1">{current.role}</Typography><Typography variant="body2" color="text.secondary">{current.os} · uptime {s.checkedAt && !unavailable ? current.uptime : 'Нет данных'}</Typography></Box><Chip size="small" color={!s.checkedAt ? 'default' : unavailable ? 'warning' : 'success'} label={!s.checkedAt ? 'Нет данных' : unavailable ? 'Не удалось проверить' : 'Доступна'} /></Stack>
        <Tabs value={s.detail} onChange={(_, detail: 0 | 1 | 2) => update({ detail })} aria-label="Данные ВМ" sx={{ my: 2, borderBottom: 1, borderColor: 'divider' }}><Tab label="Ресурсы ВМ" /><Tab label="Контейнеры" /><Tab label="Проверки" /></Tabs>
        {!s.checkedAt || unavailable ? <Alert severity={unavailable ? 'warning' : 'info'}>{unavailable ? 'Не удалось проверить ВМ. Показатели и проверки недоступны.' : 'Нажмите «Обновить данные», чтобы получить демонстрационный снимок состояния.'}</Alert> : s.detail === 0 ? <Stack gap={2}><Stack direction="row" flexWrap="wrap" gap={2}>{[[`CPU`, `${current.cpu}%`], ['RAM', `${current.ram.used} из ${current.ram.total} ГБ · доступно ${current.ram.available} ГБ`], ['Swap', current.swap], ['Docker daemon', current.docker.daemon]].map(([label, value]) => <Paper key={label} variant="outlined" sx={{ p: 2, flex: 1, minWidth: 170 }}><Typography variant="body2" color="text.secondary">{label}</Typography><Typography variant="subtitle1">{value}</Typography></Paper>)}</Stack><Typography variant="subtitle1">Файловые системы</Typography><TableFrame label="Файловые системы ВМ"><TableHead><TableRow><TableCell>Раздел</TableCell><TableCell>Объём</TableCell><TableCell>Занято</TableCell><TableCell>Свободно</TableCell><TableCell>Inodes занято</TableCell><TableCell>Режим</TableCell></TableRow></TableHead><TableBody>{current.disks.map(disk => <TableRow key={disk.path}><TableCell>{disk.path}</TableCell><TableCell>{disk.total}</TableCell><TableCell>{disk.used}</TableCell><TableCell>{disk.free}</TableCell><TableCell>{disk.inodes}</TableCell><TableCell><Chip size="small" color={disk.mode === 'ro' ? 'error' : 'default'} label={disk.mode === 'ro' ? 'Только чтение' : 'Чтение / запись'} /></TableCell></TableRow>)}</TableBody></TableFrame><Alert severity={current.disks.some(disk => disk.mode === 'ro') ? 'warning' : 'info'}>Docker data-root: {current.docker.root} · раздел {current.docker.mount} · заполнение {current.docker.fill} · объекты Docker {current.docker.objects}. Объём объектов не равен заполнению раздела.</Alert></Stack> : s.detail === 1 ? <Stack gap={2}>{s.checkedScenario === 'unknown-config' && current.id === 'chats' && <Alert severity="warning">Ожидаемый состав контейнеров не удалось прочитать. Проверка отсутствующих контейнеров неполная.</Alert>}{missingExpectedContainers(current, s.checkedScenario || 'normal').map(item => <Alert key={item.name} severity="error">Ожидаемый контейнер {item.name} отсутствует по доступной конфигурации установки.</Alert>)}{s.checkedScenario !== 'unknown-config' && discoveredContainers(current).filter(item => item.expected && item.state === 'Остановлен').map(item => <Alert key={item.name} severity="warning">Ожидаемый контейнер {item.name} остановлен.</Alert>)}<TextField size="small" label="Поиск контейнера" value={search} onChange={event => setSearch(event.target.value)} sx={{ maxWidth: 320 }} /><TableFrame label="Обнаруженные контейнеры"><TableHead><TableRow><TableCell>Контейнер</TableCell><TableCell>Состояние</TableCell><TableCell>RestartCount</TableCell><TableCell>OOMKilled</TableCell></TableRow></TableHead><TableBody>{filteredContainers.map(item => <TableRow key={item.name}><TableCell>{item.name}{item.state === 'Отсутствует' && <Typography variant="caption" display="block">{item.expected ? 'Ожидаемый по Compose' : 'Необязательный компонент'}</Typography>}</TableCell><TableCell><Chip size="small" color={item.state === 'Остановлен' ? 'warning' : 'default'} label={item.state} /></TableCell><TableCell>{item.restarts ?? 'Нет данных'}</TableCell><TableCell>{item.oom === null ? 'Нет данных' : item.oom ? 'Да' : 'Нет'}</TableCell></TableRow>)}{!filteredContainers.length && <TableRow><TableCell colSpan={4}>Контейнеры не найдены</TableCell></TableRow>}</TableBody></TableFrame><Typography variant="caption" color="text.secondary">RestartCount накопительный для текущего экземпляра контейнера и может сброситься при пересоздании. OOMKilled «Нет» не исключает проблем с памятью. Работающий контейнер не подтверждает доступность приложения.</Typography></Stack> : <Stack gap={2}><TableFrame label="Проверки компонентов"><TableHead><TableRow><TableCell>Объект</TableCell><TableCell>ВМ</TableCell><TableCell>Тип проверки</TableCell><TableCell>Цель</TableCell><TableCell>Результат</TableCell></TableRow></TableHead><TableBody>{displayedChecks.map(check => <TableRow key={check.object}><TableCell>{check.object}</TableCell><TableCell>{current.name}</TableCell><TableCell>{check.method}</TableCell><TableCell>{checkTarget(current, check.object)}</TableCell><TableCell><Chip size="small" color={check.result === 'passed' ? 'success' : check.result === 'failed' ? 'error' : 'warning'} label={check.result === 'passed' ? 'Пройдена' : check.result === 'failed' ? 'Не пройдена' : 'Не выполнена'} />{check.reason && <Typography variant="caption" display="block">{check.reason}</Typography>}</TableCell></TableRow>)}</TableBody></TableFrame><Typography variant="caption" color="text.secondary">Показаны только применимые проверки установленных компонентов. Их результат не является оценкой исправности всего продукта.</Typography></Stack>}
      </Paper>
    </Stack> : <Stack gap={3}>
      <Paper variant="outlined" sx={{ p: 2.5 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={2}>
          <Box><Typography variant="h6">Диагностические пакеты</Typography><Typography variant="body2" color="text.secondary">История формирования и файлы отдельных ВМ.</Typography></Box>
          <Button variant="contained" disabled={active} onClick={openNew}>Сформировать</Button>
        </Stack>
      </Paper>
      <TableFrame label="История формирования диагностических пакетов">
        <TableHead><TableRow><TableCell>Пакет / время, МСК</TableCell><TableCell>Область</TableCell><TableCell>ВМ</TableCell><TableCell>Статус</TableCell><TableCell>Действия</TableCell></TableRow></TableHead>
        <TableBody>{s.jobs.map(item => {
          const files = item.files.filter(file => file.status !== 'unavailable');
          return <TableRow key={item.id}>
            <TableCell>{item.id}<Typography variant="body2" color="text.secondary">{item.date}</Typography></TableCell>
            <TableCell>{scopeNames[item.scope]}</TableCell><TableCell>{item.nodes.length}</TableCell><TableCell><StatusChip status={item.status} /></TableCell>
            <TableCell><Stack direction="row" gap={1} flexWrap="wrap"><Button size="small" onClick={() => openExisting(item)}>{item.status === 'running' ? 'Ход выполнения' : 'Подробнее'}</Button>{files.length > 0 && <Button size="small" startIcon={<DownloadOutlined />} onClick={event => setDownloadMenu({ anchor: event.currentTarget, jobId: item.id })}>Скачать .hcr</Button>}</Stack></TableCell>
          </TableRow>;
        })}</TableBody>
      </TableFrame>
      <Typography variant="caption" color="text.secondary">Скачиваемые .hcr — демонстрационные файлы без реальных данных и шифрования. Они не пригодны для передачи в поддержку.</Typography>
    </Stack>}
    <Menu anchorEl={downloadMenu?.anchor} open={!!downloadMenu && visible} onClose={() => setDownloadMenu(null)}>
      {s.jobs.find(item => item.id === downloadMenu?.jobId)?.files.filter(file => file.status !== 'unavailable').map(file => <MenuItem key={file.vm} onClick={() => { const item = s.jobs.find(job => job.id === downloadMenu?.jobId); if (item) download(item, file); setDownloadMenu(null); }}>{vmName(file.vm)}{file.status === 'truncated' ? ' · усечено' : ''}</MenuItem>)}
    </Menu>
    <Dialog open={dialogOpen && visible} onClose={() => setDialogOpen(false)} maxWidth={false} aria-labelledby="logs-workflow-title"
      slotProps={{ paper: { sx: { width: { xs: 'calc(100vw - 32px)', sm: 'min(780px, calc(100vw - 48px))' }, maxWidth: 'none', height: 'calc(100dvh - 80px)', maxHeight: 'calc(100dvh - 80px)', m: { xs: '40px 16px', sm: '40px 24px' }, display: 'flex', flexDirection: 'column', overflow: 'hidden' } } }}>
      <Box component="header" sx={{ flexShrink: 0, px: { xs: 2, sm: 3 }, py: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Typography id="logs-workflow-title" variant="h6" component="h2">Сформировать диагностический пакет</Typography>
        <Typography variant="body2" color="text.secondary">Разовый сбор по выбранным ВМ · демонстрация</Typography>
      </Box>
      <DialogContent sx={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', overflowX: 'hidden', px: { xs: 2, sm: 3 }, py: '24px !important' }}>
        <Stepper activeStep={dialogStep} alternativeLabel sx={{ display: { xs: 'none', sm: 'flex' }, mb: 3 }}>{workflowSteps.map(label => <Step key={label}><StepLabel>{label}</StepLabel></Step>)}</Stepper>
        <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'block', sm: 'none' }, mb: 2 }}>Шаг {dialogStep + 1} из {workflowSteps.length} · {workflowSteps[dialogStep]}</Typography>
        {dialogStep === 0 && <Stack gap={2}>
          <Typography variant="subtitle1">Настройка пакета</Typography>
          <ScopeSelect label="Область пакета" value={s.packetScope} onChange={changePacketScope} />
          <Typography variant="body2" color="text.secondary">По умолчанию выбраны все связанные ВМ, включая выделенную БД Встреч. Выбор не меняет область просмотра состояния.</Typography>
          <Typography variant="subtitle2">ВМ для пакета</Typography>
          {packetIds.map(id => <FormControlLabel key={id} control={<Checkbox checked={s.selected.includes(id)} onChange={event => update({ selected: event.target.checked ? [...s.selected, id] : s.selected.filter(value => value !== id) })} />} label={`${vmName(id)} · ${vms.find(vm => vm.id === id)!.role}`} />)}
          {s.selected.length < packetIds.length && <Alert severity="warning">Часть связанных ВМ исключена. Диагностика может быть неполной.</Alert>}
          {!s.selected.length && <Alert severity="error">Выберите хотя бы одну ВМ.</Alert>}
          <FormControlLabel control={<Checkbox checked={s.logs} onChange={event => update({ logs: event.target.checked })} />} label="Включить логи сервисов" />
          {s.logs && <TextField select size="small" label="Период логов" value={s.period} onChange={event => update({ period: event.target.value as '30m' | 'all' })}><MenuItem value="30m">Последние 30 минут</MenuItem><MenuItem value="all">Все доступные логи</MenuItem></TextField>}
        </Stack>}
        {dialogStep === 1 && <Stack gap={2}>
          <Typography variant="subtitle1">Подтверждение</Typography>
          <Paper variant="outlined" sx={{ p: 2 }}><Typography variant="body2">Область: {scopeNames[s.packetScope]}</Typography><Typography variant="body2">ВМ: {s.selected.map(vmName).join(', ')}</Typography><Typography variant="body2">Логи сервисов: {s.logs ? s.period === 'all' ? 'все доступные' : 'последние 30 минут' : 'не включены'}</Typography></Paper>
          {s.selected.length < packetIds.length && <Alert severity="warning">Исключены связанные ВМ. Результат может не содержать данных, нужных для анализа.</Alert>}
          {s.logs && s.period === 'all' && <Alert severity="warning">«Все доступные» ограничено фактически сохранившимися логами. При достижении технических пределов данные могут быть усечены.</Alert>}
          <Alert severity="info">Сбор запускается только по запросу, без изменения конфигурации и перезапуска сервисов. Внешние неуправляемые зависимости не включаются в пакет. В целевой реализации нужны пределы объёма логов на источник и пакет, времени обработки, нагрузки и доступного места на диске.</Alert>
          <Typography variant="body2" color="text.secondary">Целевой защищённый формат, исключение паролей, токенов и приватных ключей, пределы сбора и очистка временных файлов требуют серверной реализации и согласования. Прототип создаёт только демонстрационный файл .hcr из случайных байтов. Не передавайте его в поддержку. При запрете формирования пакета политикой ИБ используйте ручную инженерную диагностику.</Typography>
        </Stack>}
        {(dialogStep === 2 || dialogStep === 3) && job && <JobReport job={job} expanded={reportExpanded} onToggle={() => setReportExpanded(value => !value)} onDownload={file => download(job, file)} now={now} />}
      </DialogContent>
      <DialogActions sx={{ flexShrink: 0, borderTop: 1, borderColor: 'divider', px: { xs: 2, sm: 3 }, py: 2, justifyContent: 'space-between' }}>
        <Button color="inherit" onClick={() => setDialogOpen(false)}>{dialogStep < 2 ? 'Отмена' : 'Закрыть'}</Button>
        <Stack direction="row" gap={1}>{dialogStep === 1 && <Button onClick={() => setDialogStep(0)}>Назад</Button>}{dialogStep === 0 && <Button variant="contained" disabled={!s.selected.length || active} onClick={() => setDialogStep(1)}>К подтверждению</Button>}{dialogStep === 1 && <Button variant="contained" disabled={!s.selected.length || active} onClick={startJob}>Сформировать</Button>}{dialogStep === 2 && job?.status === 'running' && <Button disabled>Формируется</Button>}</Stack>
      </DialogActions>
    </Dialog>
    <DemoControls scenario={s.scenario} scenarios={[["normal", "Доступные ВМ"], ["unavailable", "Частичная недоступность"], ["all-unavailable", "Все ВМ недоступны"], ["unknown-config", "Неизвестный состав"], ["unknown", "Проверка не выполнена"], ["limits", "Лимит объёма логов"]]} disabled={active || s.collecting} onChange={scenario => update({ scenario: scenario as Scenario })} onReset={() => { set(seed()); setDialogOpen(false); setDialogJobId(null); setDownloadMenu(null); notify('Демоданные логов и диагностики восстановлены'); }} />
  </ServerPageLayout>;
}
