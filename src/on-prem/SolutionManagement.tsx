import ServerPageLayout from './ServerPageLayout';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Accordion, AccordionDetails, AccordionSummary, Alert, AlertTitle, Box, Button, Checkbox, Chip, Dialog, DialogActions,
  DialogContent, FormControl, FormControlLabel, IconButton, InputLabel, LinearProgress, MenuItem, Paper,
  Select, Stack, Step, StepLabel, Stepper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, ToggleButton,
  ToggleButtonGroup, Tooltip, Typography,
} from '@mui/material';
import { BlockOutlined, CheckCircleOutline, CloseOutlined, ErrorOutline, ExpandMoreOutlined, InfoOutlined, WarningAmberOutlined } from '@mui/icons-material';
import { OverviewOperationContext } from './lab/session';
import { DemoControls, FeatureVisible, useStoredState } from './shared';
import {
  actionNames, advanceOperation, applyOperationStates, buildPlan, currentSnapshotReady, initialServiceStates, inventoryFor, newOperation,
  operationChecks, productNames, scopeNames, snapshotReady, solutionAggregate, targetLabel,
  type Action, type Inventory, type ItemResult, type Scenario, type Scope, type ServiceState, type SolutionOperation,
} from './solution-model';

const STORAGE_KEY = 'mts-link-on-prem-solution-v1';
export type State = { version: 1; scenario: Scenario; scope: Scope; target: string; action: Action; states: Record<string, ServiceState>; operations: SolutionOperation[] };
const scenarios: [Scenario, string][] = [
  ['distributed', 'Распределённая инсталляция'], ['aio', 'All-in-One'], ['reduced', 'Сокращённый состав'],
  ['dedicated', 'Выделенные БД, брокер и хранилище'], ['shared', 'Общая зависимость'],
  ['partial', 'Частичный сбой остановки'], ['failed', 'Ошибка выполнения'], ['verification', 'Ошибка проверки согласованности'], ['unavailable', 'Недоступная ВМ'],
  ['restart', 'Перезапуск с проверками'], ['recovery', 'Возврат к выполняемой операции'],
];
function seed(scenario: Scenario = 'distributed'): State {
  const inventory = inventoryFor(scenario);
  const states = initialServiceStates(inventory, scenario);
  const base: State = { version: 1, scenario, scope: 'solution', target: '', action: scenario === 'restart' ? 'restart' : scenario === 'recovery' ? 'on' : 'off', states, operations: [] };
  if (scenario === 'recovery') {
    const plan = buildPlan(inventory, states, 'solution', '', 'on');
    base.operations = [advanceOperation(newOperation(plan, inventory, scenario, Date.now() - 1500), inventory, Date.now())];
  }
  return base;
}
function statusLabel(value: SolutionOperation['status']): string {
  return { pending: 'Ожидает', running: 'Выполняется', success: 'Успешно', partial: 'Частично выполнено', failed: 'Ошибка', blocked: 'Заблокировано зависимостями' }[value];
}
function resultLabel(value: ItemResult): string {
  return { pending: 'Ожидает', running: 'Выполняется', success: 'Подтверждено', error: 'Ошибка', unavailable: 'Узел недоступен' }[value];
}
function resultColor(value: ItemResult): 'default' | 'success' | 'error' | 'warning' {
  return value === 'success' ? 'success' : value === 'error' ? 'error' : value === 'unavailable' ? 'warning' : 'default';
}
function nodeResult(op: SolutionOperation, inventory: Inventory, node: string): ItemResult {
  const services = inventory.services.filter(item => item.node === node && op.serviceIds.includes(item.id));
  const values = services.map(item => op.results[item.id] ?? 'pending');
  if (values.includes('error')) return 'error';
  if (values.includes('unavailable')) return 'unavailable';
  if (values.includes('running')) return 'running';
  if (values.includes('pending')) return 'pending';
  return 'success';
}

const settled = (value: ItemResult | undefined) => value === 'success' || value === 'error' || value === 'unavailable';
const running = (op: SolutionOperation) => op.status === 'pending' || op.status === 'running';
function operationStage(op: SolutionOperation, inventory: Inventory): string {
  if (op.status === 'pending') return 'Ожидание запуска';
  const activeId = op.serviceIds.find(id => op.results[id] === 'running');
  if (activeId) return `${op.action === 'off' ? 'Остановка' : op.action === 'on' ? 'Запуск' : 'Перезапуск'}: ${inventory.services.find(service => service.id === activeId)?.name ?? activeId}`;
  return 'Проверка результатов и готовности';
}
function OperationReport({ op, inventory }: { op: SolutionOperation; inventory: Inventory }) {
  const checks = op.checks.length ? op.checks : operationChecks(op, inventory, op.results);
  const products = [...new Set(op.serviceIds.flatMap(id => inventory.services.find(service => service.id === id)?.owners ?? []))].map(id => productNames[id]);
  const dependencies = inventory.services.filter(service => !op.serviceIds.includes(service.id) && op.serviceIds.some(id => inventory.services.find(item => item.id === id)?.dependsOn.includes(service.id)));
  const readiness = op.scope === 'solution' && op.action === 'off';
  const ready = snapshotReady(op, inventory);
  return <Stack gap={2}>
    <Box><Typography variant="subtitle1">{actionNames[op.action]} · {op.targetLabel}</Typography><Typography variant="body2" color="text.secondary">{op.date} МСК · {op.initiator} · {op.id}</Typography></Box>
    <Alert severity={op.status === 'success' ? 'success' : op.status === 'failed' || op.status === 'blocked' ? 'error' : op.status === 'partial' ? 'warning' : 'info'}>{statusLabel(op.status)}. {running(op) ? 'Отчёт обновляется по мере выполнения.' : op.status === 'success' ? 'Все затронутые компоненты прошли проверки.' : 'Проверьте ошибки и неподтверждённые результаты ниже.'}</Alert>
    <Typography variant="body2">Продукты: {products.join(', ') || 'управляемая инфраструктура'} · {op.serviceIds.length} компонентов · {op.nodeIds.length} ВМ</Typography>
    {!!dependencies.length && <Typography variant="body2" color="text.secondary">Общие зависимости вне области операции: {dependencies.map(service => service.name).join(', ')}. Их готовность этим отчётом не подтверждается.</Typography>}
    {readiness && <Alert severity={ready ? 'success' : running(op) ? 'info' : 'warning'}>{ready ? 'На момент операции готовность к снапшотам ВМ была подтверждена' : 'По результатам операции готовность к снапшотам не подтверждена'}<Typography variant="body2">{ready ? 'Все обязательные проверки прошли. Текущая готовность зависит от последующих операций и состояния компонентов.' : 'Ожидаются либо не пройдены остановка и проверки согласованности обязательных компонентов.'}</Typography></Alert>}
    <TableContainer component={Paper} variant="outlined"><Table size="small" aria-label="Результаты по компонентам" sx={{ tableLayout: 'fixed' }}><TableHead><TableRow><TableCell sx={{ width: '45%' }}>Компонент</TableCell><TableCell sx={{ width: '20%' }}>ВМ</TableCell><TableCell sx={{ width: '35%' }}>Результат</TableCell></TableRow></TableHead><TableBody>
      {op.serviceIds.map(id => { const service = inventory.services.find(item => item.id === id); const result = op.results[id] ?? 'pending'; return <TableRow key={id}><TableCell sx={{ overflowWrap: 'anywhere', px: { xs: 1, sm: 2 } }}>{service?.name ?? id}</TableCell><TableCell sx={{ overflowWrap: 'anywhere', px: { xs: 1, sm: 2 } }}>{service?.node ?? '—'}</TableCell><TableCell sx={{ px: { xs: 1, sm: 2 } }}><Chip size="small" variant={result === 'pending' || result === 'running' ? 'outlined' : 'filled'} color={resultColor(result)} label={resultLabel(result)} sx={{ maxWidth: '100%', height: 'auto', '& .MuiChip-label': { whiteSpace: 'normal', py: .5 } }} />{result === 'error' && <Typography variant="caption" display="block" color="error">Ошибка проверки сервиса</Typography>}{result === 'unavailable' && <Typography variant="caption" display="block" color="warning.main">Состояние не подтверждено</Typography>}</TableCell></TableRow>; })}
    </TableBody></Table></TableContainer>
    <Accordion disableGutters variant="outlined"><AccordionSummary expandIcon={<ExpandMoreOutlined />}>Узлы (ВМ) · {op.nodeIds.length}</AccordionSummary><AccordionDetails><TableContainer><Table size="small" aria-label="Результаты по узлам"><TableBody>{op.nodeIds.map(node => <TableRow key={node}><TableCell sx={{ overflowWrap: 'anywhere' }}>{node}</TableCell><TableCell><Chip size="small" color={resultColor(nodeResult(op, inventory, node))} label={resultLabel(nodeResult(op, inventory, node))} /></TableCell></TableRow>)}</TableBody></Table></TableContainer></AccordionDetails></Accordion>
    <Accordion disableGutters variant="outlined"><AccordionSummary expandIcon={<ExpandMoreOutlined />}>Зависимости и проверки · {checks.length}</AccordionSummary><AccordionDetails><Stack gap={1}><Typography variant="body2" color="text.secondary">Проверки готовности и зависимостей обновляются вместе с результатами компонентов.</Typography><TableContainer><Table size="small" aria-label="Проверки операции"><TableBody>{checks.map(check => <TableRow key={check.id}><TableCell sx={{ overflowWrap: 'anywhere' }}>{check.label}</TableCell><TableCell><Chip size="small" color={check.status === 'success' ? 'success' : check.status === 'error' ? 'error' : 'warning'} label={check.status === 'success' ? 'Подтверждено' : check.status === 'error' ? 'Ошибка' : 'Не подтверждено'} /><Typography variant="caption" display="block" color="text.secondary">{check.detail}</Typography></TableCell></TableRow>)}</TableBody></Table></TableContainer></Stack></AccordionDetails></Accordion>
  </Stack>;
}

function OperationProgress({ op, inventory }: { op: SolutionOperation; inventory: Inventory }) {
  const processed = op.serviceIds.filter(id => settled(op.results[id])).length;
  return <Stack gap={2.5} aria-live="polite">
    <Box><Typography variant="h6">{actionNames[op.action]} · {op.targetLabel}</Typography><Typography variant="body2" color="text.secondary">Операция {op.id} · {op.date} МСК</Typography></Box>
    <Box><Typography variant="subtitle2" sx={{ mb: 1 }}>{statusLabel(op.status)}</Typography><LinearProgress /><Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Обработано компонентов: {processed} из {op.serviceIds.length}. Процент готовности не рассчитывается до завершения проверок.</Typography></Box>
    <Typography variant="body2">Текущий этап: {operationStage(op, inventory)}.</Typography>
    <Alert severity="info">Операция продолжится, если закрыть окно или перейти в другой раздел. Повторный запуск не требуется.</Alert>
  </Stack>;
}

function FinalResult({ op, inventory }: { op: SolutionOperation; inventory: Inventory }) {
  const successful = op.serviceIds.filter(id => op.results[id] === 'success').length;
  const ready = snapshotReady(op, inventory);
  const shutdown = op.scope === 'solution' && op.action === 'off';
  const outcome = op.status === 'success' ? {
    title: 'Операция завершена', text: op.action === 'off' ? 'Остановка затронутых компонентов подтверждена.' : 'Все затронутые компоненты прошли проверки готовности.', color: 'success.main', icon: <CheckCircleOutline fontSize="large" />,
  } : op.status === 'partial' ? {
    title: 'Операция выполнена частично', text: 'Остановка компонентов или обязательные проверки завершились с ошибкой либо не были подтверждены. Общая успешность не подтверждена.', color: 'warning.main', icon: <WarningAmberOutlined fontSize="large" />,
  } : op.status === 'blocked' ? {
    title: 'Операция заблокирована', text: 'Зависимости не позволяют безопасно выполнить выбранное действие.', color: 'error.main', icon: <BlockOutlined fontSize="large" />,
  } : {
    title: 'Операция завершилась ошибкой', text: 'Не удалось подтвердить выполнение операции. Проверьте результаты по компонентам и узлам.', color: 'error.main', icon: <ErrorOutline fontSize="large" />,
  };
  return <Stack gap={2.5} aria-live="polite">
    <Stack direction="row" alignItems="flex-start" gap={1.5}><Box sx={{ color: outcome.color, display: 'flex' }}>{outcome.icon}</Box><Box><Typography variant="h6">{outcome.title}</Typography><Typography variant="body2" color="text.secondary">{outcome.text}</Typography></Box></Stack>
    <Paper variant="outlined" sx={{ p: 2 }}><Typography variant="body2">{actionNames[op.action]} · {op.targetLabel}</Typography><Typography variant="body2" color="text.secondary">Успешно обработано: {successful} из {op.serviceIds.length} компонентов · {op.nodeIds.length} ВМ</Typography></Paper>
    {shutdown && <Alert severity={ready ? 'success' : 'warning'}>{ready ? 'На момент операции готовность к снапшотам ВМ была подтверждена' : 'По результатам операции готовность к снапшотам не подтверждена'}<Typography variant="body2">{ready ? 'Все обязательные проверки прошли. Текущая готовность зависит от последующих операций и состояния компонентов.' : 'Одна или несколько обязательных проверок не пройдены либо не подтверждены. Проблемные компоненты и проверки указаны в отчёте.'}</Typography></Alert>}
    {shutdown && <Typography variant="body2" color="text.secondary">Снапшоты создаются заказчиком вне админки. После обслуживания питание выключенных ВМ восстанавливается внешними средствами; затем запустите управляемые сервисы и проверьте готовность продуктов.</Typography>}
  </Stack>;
}

export default function SolutionManagement({ notify }: { notify: (message: string) => void }) {
  const [s, set] = useStoredState<State>(STORAGE_KEY, () => seed(), value => value?.operations && value?.states && scenarios.some(([id]) => id === value.scenario) ? value : seed());
  const visible = useContext(FeatureVisible);
  const overviewRequest = useContext(OverviewOperationContext);
  useEffect(() => {
    if (!visible || overviewRequest?.section !== 'solution') return;
    if (overviewRequest.serviceAction) {
      const intent = overviewRequest.serviceAction;
      const inventory = inventoryFor(s.scenario);
      if (inventory.services.some(service => service.id === intent.id) && !s.operations.some(op => op.status === 'running' || op.status === 'pending')) {
        set(current => ({ ...current, scope: 'product', target: 'service:' + intent.id, action: intent.action }));
        starting.current = false;
        setSelectedOperationId(null); setWizardView('configure'); setAck(false); setComposerOpen(true);
      }
      overviewRequest.consume?.(); return;
    }
    if (s.operations.some(op => op.id === overviewRequest.id)) {
      setSelectedOperationId(overviewRequest.id); setWizardView('report'); setComposerOpen(true); overviewRequest.consume?.();
    }
  }, [overviewRequest, visible]);
  const [composerOpen, setComposerOpen] = useState(false);
  const [wizardView, setWizardView] = useState<'configure' | 'confirm' | 'progress' | 'report'>('configure');
  const [ack, setAck] = useState(false);
  const [selectedOperationId, setSelectedOperationId] = useState<string | null>(null);
  const starting = useRef(false);
  const inventory = useMemo(() => inventoryFor(s.scenario), [s.scenario]);
  const plan = buildPlan(inventory, s.states, s.scope, s.target, s.action);
  const latest = s.operations[0] ?? null;
  const busy = !!latest && running(latest);
  const aggregate = solutionAggregate(inventory, s.states, latest);
  const readyForSnapshots = currentSnapshotReady(latest, inventory, s.states);
  const selectedOperation = s.operations.find(op => op.id === selectedOperationId) ?? null;
  const view = wizardView === 'progress' && selectedOperation && !running(selectedOperation) ? 'result' : wizardView;

  useEffect(() => {
    if (!busy) return;
    const tick = () => set(current => {
      const op = current.operations[0];
      if (!op || (op.status !== 'pending' && op.status !== 'running')) return current;
      const next = advanceOperation(op, inventoryFor(current.scenario), Date.now());
      if (next.status === op.status && JSON.stringify(next.results) === JSON.stringify(op.results)) return current;
      return { ...current, operations: [next, ...current.operations.slice(1)], states: next.status === 'running' || next.status === 'pending' ? current.states : applyOperationStates(current.states, next) };
    });
    const timer = window.setInterval(tick, 250);
    tick();
    return () => window.clearInterval(timer);
  }, [busy, set]);

  function changeScope(scope: Scope) { set(current => ({ ...current, scope, target: scope === 'product' ? inventory.products[0]?.id ?? '' : scope === 'vm' ? inventory.nodes[0]?.id ?? '' : '' })); }
  function closeComposer() { setComposerOpen(false); setWizardView('configure'); setSelectedOperationId(null); setAck(false); }
  function openNew() { starting.current = false; setSelectedOperationId(null); setWizardView('configure'); setAck(false); setComposerOpen(true); }
  function openOperation(op: SolutionOperation, report = false) { setSelectedOperationId(op.id); setWizardView(report ? 'report' : 'progress'); setComposerOpen(true); }
  function start() {
    if (starting.current || wizardView !== 'confirm' || !ack || busy || plan.blockers.length) return;
    starting.current = true;
    const op = newOperation(plan, inventory, s.scenario, Date.now());
    set(current => ({ ...current, operations: [op, ...current.operations].slice(0, 30) }));
    setSelectedOperationId(op.id);
    setWizardView('progress');
  }
  const overall: { title: string; description: string; severity: 'success' | 'info' | 'warning' } = aggregate.state === 'running'
    ? { title: 'Выполняется операция', description: `${actionNames[latest!.action]} · ${latest!.targetLabel}. Итоговое состояние ещё не подтверждено.`, severity: 'info' }
    : aggregate.state === 'operating' ? { title: 'Решение работает', description: `Все ${aggregate.on} управляемых компонентов отмечены работающими.`, severity: 'success' }
      : aggregate.state === 'stopped' ? { title: 'Решение остановлено', description: `Все ${aggregate.off} управляемых компонентов остановлены. Готовность к снапшотам проверяется отдельно.`, severity: 'info' }
        : aggregate.state === 'unknown' ? { title: 'Состояние решения не подтверждено', description: 'Нет подтверждённого состояния обязательных компонентов.', severity: 'warning' }
          : { title: aggregate.unknown || aggregate.unavailable.length ? 'Часть компонентов недоступна' : 'Часть компонентов остановлена', description: `Работают: ${aggregate.on}; остановлены: ${aggregate.off}; состояние не подтверждено: ${aggregate.unknown}.${aggregate.unavailable.length ? ` Недоступные узлы затрагивают: ${aggregate.unavailable.join(', ')}.` : ''}`, severity: 'warning' };
  const confirmed = latest?.serviceIds.filter(id => latest.results[id] === 'success').length ?? 0;
  const processed = latest?.serviceIds.filter(id => settled(latest.results[id])).length ?? 0;
  const failedServices = latest?.serviceIds.filter(id => latest.results[id] === 'error' || latest.results[id] === 'unavailable').map(id => inventory.services.find(service => service.id === id)?.name ?? id) ?? [];
  const failedChecks = latest?.checks.filter(check => check.status !== 'success').map(check => check.label) ?? [];
  const issues = [...new Set([...failedServices, ...failedChecks])];
  const latestSummary = !latest ? '' : running(latest) ? `Обработано ${processed} из ${latest.serviceIds.length} компонентов. Проверки продолжаются.`
    : latest.status === 'success' ? `Подтверждено ${confirmed} из ${latest.serviceIds.length} компонентов.`
      : latest.status === 'blocked' ? 'Операция не выполнена из-за зависимостей.'
        : `Подтверждено ${confirmed} из ${latest.serviceIds.length} компонентов.${issues.length ? ` Требуют внимания: ${issues.slice(0, 3).join(', ')}${issues.length > 3 ? ' и другие' : ''}.` : ' Итог требует проверки.'}`;
  const shutdown = latest?.scope === 'solution' && latest.action === 'off';
  const shutdownPending = shutdown && busy;
  const shutdownFailed = shutdown && !busy && !readyForSnapshots;
  const snapshot: { title: string; description: string; severity: 'success' | 'info' | 'warning' } = readyForSnapshots
    ? { title: 'Решение остановлено и подготовлено к созданию снапшотов ВМ', description: 'Остановка всех обязательных компонентов и проверки согласованности подтверждены в текущем модельном состоянии. Снапшоты создаются внешними средствами.', severity: 'success' }
    : shutdownPending ? { title: 'Подготовка к снапшотам выполняется', description: 'Остановка и обязательные проверки ещё не завершены. Готовность не подтверждена.', severity: 'info' }
      : shutdownFailed ? { title: 'Готовность к снапшотам не подтверждена', description: issues.length ? `Не удалось подтвердить: ${issues.join(', ')}.` : 'Остановка или обязательные проверки не подтверждены. Проверьте отчёт последней операции.', severity: 'warning' }
        : { title: 'Готовность к снапшотам не подтверждена', description: 'Для подготовки выберите «Всё решение» → «Выключить». Готовность определяется только после остановки и обязательных проверок.', severity: 'info' };
  const unavailableNodes = plan.nodes.filter(id => !inventory.nodes.find(node => node.id === id)?.available);
  const affectedProducts = [...new Set(plan.services.flatMap(service => service.owners))].map(id => productNames[id]);
  const infrastructure = plan.services.filter(service => service.infrastructure);
  return <ServerPageLayout title="Управление решением" caption="Управление запуском, остановкой и перезапуском компонентов инсталляции" actions={<Button variant="contained" disabled={busy} onClick={openNew}>Новая операция</Button>}>
    <Stack gap={1.5}>
      <Alert severity={overall.severity}><AlertTitle sx={{ mb: .25 }}>{overall.title}</AlertTitle><Typography variant="body2">{overall.description}</Typography></Alert>
      {latest && <Alert severity={latest.status === 'failed' || latest.status === 'blocked' ? 'error' : latest.status === 'partial' ? 'warning' : latest.status === 'success' ? 'success' : 'info'} sx={{ '& .MuiAlert-message': { width: '100%', minWidth: 0 } }}><Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} gap={1}>
        <Box sx={{ minWidth: 0 }}><AlertTitle sx={{ mb: .25 }}>Последняя операция · {statusLabel(latest.status)}</AlertTitle><Typography variant="body2">{actionNames[latest.action]} · {scopeNames[latest.scope]}{latest.scope !== 'solution' ? ` · ${latest.targetLabel}` : ''} · {latest.date} МСК · {latest.initiator}</Typography><Typography variant="body2" color="text.secondary">{latestSummary}</Typography></Box>
        <Button size="small" sx={{ flexShrink: 0, alignSelf: { xs: 'flex-start', sm: 'center' } }} onClick={() => openOperation(latest, !running(latest))}>Посмотреть детали</Button>
      </Stack>{running(latest) && <LinearProgress sx={{ mt: 1 }} />}</Alert>}
      <Box><Typography variant="h6" sx={{ mb: 1 }}>Технологическое окно и снапшоты</Typography><Alert severity={snapshot.severity}><AlertTitle sx={{ mb: .25 }}>{snapshot.title}</AlertTitle><Typography variant="body2">{snapshot.description}</Typography><Typography variant="body2" sx={{ mt: .5 }}>После подтверждения готовности и создания снапшотов внешними средствами включите выключенные ВМ средствами инфраструктуры, затем выберите «Всё решение» → «Включить». Готовность продуктов должна быть подтверждена проверками.</Typography></Alert></Box>
    </Stack>
    <Box sx={{ mt: 3 }}><Typography variant="h6" sx={{ mb: 1.5 }}>История операций</Typography><TableContainer component={Paper} variant="outlined"><Table size="small" aria-label="История управления решением"><TableHead><TableRow><TableCell>Дата и время, МСК</TableCell><TableCell>Действие</TableCell><TableCell>Область и объект</TableCell><TableCell>Инициатор</TableCell><TableCell>Результат</TableCell><TableCell align="right" sx={{ width: 56 }} /></TableRow></TableHead><TableBody>{s.operations.map(op => <TableRow key={op.id}><TableCell>{op.date}</TableCell><TableCell>{actionNames[op.action]}</TableCell><TableCell>{op.scope === 'solution' ? 'Всё решение' : `${scopeNames[op.scope]} · ${op.targetLabel}`}</TableCell><TableCell>{op.initiator}</TableCell><TableCell><Chip size="small" label={statusLabel(op.status)} color={op.status === 'success' ? 'success' : op.status === 'failed' || op.status === 'blocked' ? 'error' : op.status === 'partial' ? 'warning' : 'default'} /></TableCell><TableCell align="right"><Tooltip title="Посмотреть детали"><IconButton aria-label="Посмотреть детали" onClick={() => openOperation(op, true)}><InfoOutlined /></IconButton></Tooltip></TableCell></TableRow>)}{!s.operations.length && <TableRow><TableCell colSpan={6}>Операций пока нет</TableCell></TableRow>}</TableBody></Table></TableContainer></Box>
    <DemoControls scenario={s.scenario} scenarios={scenarios} disabled={busy} onChange={value => { set(seed(value as Scenario)); closeComposer(); }} onReset={() => { set(seed(s.scenario)); closeComposer(); notify('Демоданные управления решением восстановлены'); }} />

    <Dialog
      open={composerOpen && visible}
      onClose={closeComposer}
      maxWidth={false}
      aria-labelledby="solution-composer-title"
      aria-describedby="solution-composer-description"
      slotProps={{ paper: { sx: {
        width: { xs: 'calc(100vw - 32px)', sm: 'min(800px, calc(100vw - 48px))' },
        maxWidth: 'none', height: 'calc(100dvh - 80px)', maxHeight: 'calc(100dvh - 80px)',
        m: { xs: '40px 16px', sm: '40px 24px' }, display: 'flex', flexDirection: 'column', overflow: 'hidden',
      } } }}
    >
      <Box component="header" sx={{ position: 'relative', flexShrink: 0, px: { xs: 2, sm: 3 }, py: 2, pr: 7, borderBottom: 1, borderColor: 'divider' }}>
        <Typography id="solution-composer-title" variant="h6" component="h2">{view === 'configure' || view === 'confirm' ? 'Новая операция' : view === 'report' ? 'Отчёт об операции' : view === 'progress' ? 'Выполнение операции' : 'Результат операции'}</Typography>
        <Typography id="solution-composer-description" variant="body2" color="text.secondary" sx={{ mt: .5 }}>
          {view === 'configure' ? 'Выберите область и действие, затем проверьте воздействие.' : view === 'confirm' ? 'Проверьте выбранную операцию перед запуском.' : selectedOperation ? `${actionNames[selectedOperation.action]} · ${selectedOperation.targetLabel}` : 'Демонстрационная операция'}
        </Typography>
        <IconButton aria-label="Закрыть" onClick={closeComposer} sx={{ position: 'absolute', top: 16, right: { xs: 12, sm: 20 } }}><CloseOutlined /></IconButton>
      </Box>
      <DialogContent key={view} sx={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', overflowX: 'hidden', px: { xs: 2, sm: 3 }, py: '24px !important' }}>
        {view !== 'report' && <Box sx={{ mb: 3 }}><Stepper activeStep={view === 'configure' ? 0 : view === 'confirm' ? 1 : view === 'progress' ? 2 : 3} alternativeLabel sx={{ display: { xs: 'none', sm: 'flex' } }}>{['Настройка', 'Подтверждение', 'Выполнение', 'Результат'].map(label => <Step key={label}><StepLabel>{label}</StepLabel></Step>)}</Stepper><Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'block', sm: 'none' } }}>{view === 'configure' ? 'Шаг 1 из 4 · Настройка' : view === 'confirm' ? 'Шаг 2 из 4 · Подтверждение' : view === 'progress' ? 'Шаг 3 из 4 · Выполнение' : 'Шаг 4 из 4 · Результат'}</Typography></Box>}
        {view === 'configure' ? <Stack gap={3}>
          <Box>
            <Typography variant="subtitle1" sx={{ mb: 1 }}>Область операции</Typography>
            <ToggleButtonGroup exclusive value={s.scope} onChange={(_, value: Scope | null) => value && changeScope(value)} size="small" sx={{ flexWrap: 'wrap', gap: .5, '& .MuiToggleButton-root': { borderRadius: '8px !important', border: '1px solid', borderColor: 'divider' } }} aria-label="Область операции">
              {(Object.keys(scopeNames) as Scope[]).map(scope => <ToggleButton key={scope} value={scope}>{scopeNames[scope]}</ToggleButton>)}
            </ToggleButtonGroup>
            {s.scope !== 'solution' && <FormControl size="small" fullWidth sx={{ maxWidth: 480, mt: 2 }}>
              <InputLabel id="solution-target-label">{s.scope === 'vm' ? 'Узел (ВМ)' : 'Продукт или компонент'}</InputLabel>
              <Select labelId="solution-target-label" value={s.target} label={s.scope === 'vm' ? 'Узел (ВМ)' : 'Продукт или компонент'} onChange={event => set(current => ({ ...current, target: event.target.value }))}>
                {s.scope === 'vm' ? inventory.nodes.map(node => <MenuItem key={node.id} value={node.id}>{node.name}{!node.available ? ' · недоступен' : ''}</MenuItem>) : [
                  ...inventory.products.map(product => <MenuItem key={`product:${product.id}`} value={product.id}>{product.name}</MenuItem>),
                  ...inventory.services.map(service => <MenuItem key={`service:${service.id}`} value={`service:${service.id}`}>Компонент: {service.name}</MenuItem>),
                ]}
              </Select>
            </FormControl>}
            {s.scope === 'vm' && <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Управляются сервисы на выбранной ВМ. Питание ВМ через админку не выключается.</Typography>}
          </Box>
          <Box>
            <Typography variant="subtitle1" sx={{ mb: 1 }}>Действие</Typography>
            <Stack direction="row" gap={1} flexWrap="wrap">{(Object.keys(actionNames) as Action[]).map(action => {
              const candidate = buildPlan(inventory, s.states, s.scope, s.target, action);
              const disabled = busy || candidate.blockers.length > 0;
              return <Tooltip key={action} title={busy ? 'Дождитесь завершения текущей операции' : candidate.blockers.join(' ')}><span tabIndex={disabled ? 0 : undefined}><Button variant={s.action === action ? 'contained' : 'outlined'} color={action === 'off' && s.action === action ? 'error' : 'primary'} disabled={disabled} onClick={() => set(current => ({ ...current, action }))}>{actionNames[action]}</Button></span></Tooltip>;
            })}</Stack>
          </Box>
          <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 2 }}>
            <Typography variant="subtitle1" sx={{ mb: 1 }}>Воздействие</Typography>
            <Typography variant="body2"><strong>{actionNames[s.action]}: {targetLabel(inventory, s.scope, s.target)}</strong> · {plan.services.length} компонентов · {plan.nodes.length} ВМ</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Продукты: {affectedProducts.join(', ') || 'управляемая инфраструктура'}.</Typography>
            <Typography variant="body2" color="text.secondary">{s.scope === 'vm' ? 'Затрагиваются сервисы выбранной ВМ, без управления её питанием.' : s.scope === 'solution' ? 'Затрагиваются все установленные продукты и управляемые инфраструктурные компоненты.' : 'Остальные продукты сохраняют работу, если не требуется общая зависимость.'}</Typography>
            {s.action !== 'on' && <Typography variant="body2" color="warning.main" sx={{ mt: 1 }}>Возможен перерыв в работе пользователей и активных сеансов.</Typography>}
            <Accordion disableGutters variant="outlined" sx={{ mt: 1.5 }}><AccordionSummary expandIcon={<ExpandMoreOutlined />}>Компоненты и узлы · {plan.services.length} / {plan.nodes.length}</AccordionSummary><AccordionDetails><Typography variant="body2">Сервисы: {plan.services.map(service => service.name).join(', ') || 'не выбраны'}.</Typography><Typography variant="body2" sx={{ mt: 1 }}>Узлы: {plan.nodes.join(', ') || 'не выбраны'}.</Typography></AccordionDetails></Accordion>
          </Box>
          <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 2 }}>
            <Typography variant="subtitle1" sx={{ mb: 1 }}>Зависимости и проверки</Typography>
            {!!plan.dependencies.length && <Typography variant="body2" color="text.secondary">Общие зависимости вне области операции: {plan.dependencies.map(service => service.name).join(', ')}.</Typography>}
            {!!unavailableNodes.length && <Alert severity="warning" sx={{ mt: 1 }}>Недоступные узлы: {unavailableNodes.join(', ')}. Их фактическое состояние нельзя подтвердить; общий результат может быть частичным.</Alert>}
            {!!plan.blockers.length ? <Alert severity="error" sx={{ mt: 1 }}><strong>Операция заблокирована.</strong> {plan.blockers.join(' ')} {plan.reason}</Alert> : <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Блокирующих зависимостей не обнаружено. Проверки выполнения ещё не проводились.</Typography>}
            {s.scope === 'solution' && s.action === 'off' && <Box sx={{ mt: 1.5 }}><Typography variant="body2" sx={{ fontWeight: 500 }}>Перед снапшотами будут проверены:</Typography><Typography variant="body2" color="text.secondary">Остановка и состояние всех {plan.services.length} обязательных компонентов; {infrastructure.map(service => service.name).join(', ')}; согласованность БД, обработка очередей и завершение записи в хранилище, если они установлены. До выполнения готовность не подтверждена.</Typography></Box>}
          </Box>
        </Stack> : view === 'confirm' ? <Stack gap={2.5}>
          <Box><Typography variant="subtitle1">Проверка операции</Typography><Typography variant="body2" color="text.secondary">Операция начнётся только после подтверждения.</Typography></Box>
          <Box><Typography variant="body2" color="text.secondary">Действие и область</Typography><Typography sx={{ fontWeight: 600 }}>{actionNames[s.action]} · {targetLabel(inventory, s.scope, s.target)}</Typography><Typography variant="body2" color="text.secondary">{plan.services.length} компонентов на {plan.nodes.length} ВМ · {affectedProducts.join(', ') || 'управляемая инфраструктура'}</Typography></Box>
          <Box><Typography variant="subtitle2" sx={{ mb: .5 }}>Затронутые компоненты</Typography><Typography variant="body2">{plan.services.map(service => service.name).join(', ')}.</Typography></Box>
          {!!plan.dependencies.length && <Box><Typography variant="subtitle2" sx={{ mb: .5 }}>Общие зависимости</Typography><Typography variant="body2">{plan.dependencies.map(service => service.name).join(', ')}.</Typography></Box>}
          {s.scope === 'solution' && s.action === 'off' && <Typography variant="body2" color="text.secondary">Готовность к снапшотам будет определена только после остановки и проверок всех обязательных компонентов, БД, брокера и хранилища. Снапшоты создаются отдельно.</Typography>}
          {s.scope === 'vm' && <Typography variant="body2" color="text.secondary">Останавливаются или запускаются сервисы на ВМ; её питание не меняется.</Typography>}
          <Alert severity={s.action === 'off' || s.action === 'restart' ? 'warning' : 'info'}>Операция может прервать работу пользователей и активные сеансы. Фактический результат будет показан по компонентам и узлам.{unavailableNodes.length ? ` Недоступные узлы: ${unavailableNodes.join(', ')}.` : ''}</Alert>
          <FormControlLabel control={<Checkbox checked={ack} onChange={event => setAck(event.target.checked)} />} label="Я проверил(а) воздействие и подтверждаю операцию" />
        </Stack> : view === 'progress' && selectedOperation ? <OperationProgress op={selectedOperation} inventory={inventory} /> : view === 'result' && selectedOperation ? <FinalResult op={selectedOperation} inventory={inventory} /> : view === 'report' && selectedOperation ? <OperationReport op={selectedOperation} inventory={inventory} /> : null}
      </DialogContent>
      <DialogActions sx={{ flexShrink: 0, borderTop: 1, borderColor: 'divider', px: { xs: 2, sm: 3 }, py: 2, justifyContent: 'space-between' }}>
        {view === 'configure' && <><Button color="inherit" onClick={closeComposer}>Отмена</Button><Button variant="contained" disabled={busy || !!plan.blockers.length} onClick={() => { setWizardView('confirm'); setAck(false); }}>Продолжить</Button></>}
        {view === 'confirm' && <><Button color="inherit" onClick={() => { setWizardView('configure'); setAck(false); }}>Назад</Button><Button variant="contained" color={s.action === 'off' ? 'error' : 'primary'} disabled={busy || !!plan.blockers.length || !ack} onClick={start}>Подтвердить операцию</Button></>}
        {view === 'progress' && <><Button color="inherit" onClick={closeComposer}>Скрыть</Button><Button onClick={() => setWizardView('report')}>Подробнее</Button></>}
        {view === 'report' && <><Button color="inherit" onClick={() => setWizardView('progress')}>Назад</Button><Button variant="contained" onClick={closeComposer}>{selectedOperation && running(selectedOperation) ? 'Скрыть' : 'Готово'}</Button></>}
        {view === 'result' && <><Button onClick={() => setWizardView('report')}>Посмотреть детали</Button><Button variant="contained" onClick={closeComposer}>Готово</Button></>}
      </DialogActions>
    </Dialog>
  </ServerPageLayout>;
}
