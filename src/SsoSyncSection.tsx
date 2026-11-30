import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { Alert, Box, Button, Checkbox, Chip, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, InputAdornment, LinearProgress, List, ListItemButton, ListItemText, MenuItem, Paper, Stack, Switch, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography } from '@mui/material';
import { AddOutlined, CloseOutlined, ContentCopyOutlined, MoreVertOutlined, VisibilityOffOutlined, VisibilityOutlined } from '@mui/icons-material';
import { Dialog, Menu, TextField } from './app/ModeVisibility';
import type { Group } from './data';
import type { Employee } from './employee-data';
import { busyConnector, compatibleTypes, connectorError, connectorTypes, directoryGroups, emptyConnector, emptyRule, newSyncId, startConnector, startRule, syncDate, targetTypes, type Connector, type Rule, type SyncResult, type SyncState } from './sso-sync-model';
import SsoSyncRuleDialog, { syncFooter, syncPaper } from './SsoSyncRuleDialog';
import SsoSyncResults from './SsoSyncResults';
import { SsoIcon } from './SsoVisuals';
import { EmployeeDeletionPolicyDialog, EmployeeDeletionPolicyInformer } from './EmployeeDeletionPolicy';

type Modal = null | { kind: 'connection'; connector: Connector; creating: boolean } | { kind: 'rule'; rule: Rule } | { kind: 'deletion-policy' }
  | { kind: 'token-confirm' | 'token' | 'disable' | 'enable' | 'delete-connector' | 'groups' | 'delete-rule' | 'run' | 'operation' | 'history'; id: string; token?: string };
const statusNames = { active: 'Активно', ready: 'Готово к применению', error: 'Ошибка синхронизации', draft: 'Черновик' };

export default function SsoSyncSection({ state, setState, employees, groups, notify, active }: {
  state: SyncState; setState: Dispatch<SetStateAction<SyncState>>; employees: Employee[]; groups: Group[]; notify: (message: string) => void; active: boolean;
}) {
  const [modal, setModal] = useState<Modal>(null);
  const [menu, setMenu] = useState<{ anchor: HTMLElement; kind: 'connector' | 'rule'; id: string } | null>(null);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [historyId, setHistoryId] = useState('');
  const [error, setError] = useState('');
  const [clock, setClock] = useState(Date.now());
  const running = state.operations.some(operation => operation.status === 'running');
  useEffect(() => { if (!running) return; const timer = window.setInterval(() => setClock(Date.now()), 200); return () => window.clearInterval(timer); }, [running]);
  const close = () => { setModal(null); setError(''); };
  const open = (next: Exclude<Modal, null>) => { setMenu(null); setError(''); setModal(next); };
  const connector = state.connectors.find(item => item.id === (modal && 'id' in modal ? modal.id : ''));
  const rule = state.rules.find(item => item.id === (modal && 'id' in modal ? modal.id : ''));
  const menuConnector = state.connectors.find(item => item.id === menu?.id);
  const menuRule = state.rules.find(item => item.id === menu?.id);
  const history = state.operations.filter(operation => operation.ruleId === rule?.id && operation.kind === 'rule');
  const operation = modal?.kind === 'operation' ? state.operations.find(item => item.id === modal.id) : modal?.kind === 'history' ? history.find(item => item.id === historyId) ?? history[0] : undefined;
  async function copy(value: string) {
    try { await navigator.clipboard.writeText(value); notify('Скопировано'); }
    catch { setError('Не удалось скопировать. Разрешите доступ к буферу обмена или скопируйте значение вручную.'); notify('Не удалось скопировать в буфер обмена'); }
  }
  function showGroups(item: Connector) { setSelectedGroups([...item.groupIds]); open({ kind: 'groups', id: item.id }); }
  function apply(result: SyncResult): string {
    const next = startRule(state, result, employees, groups);
    if (typeof next === 'string') return next;
    setState(next); open({ kind: 'operation', id: next.operations[0].id }); return '';
  }
  function ruleStatus(item: Rule) {
    if (state.operations.some(operation => operation.ruleId === item.id && operation.status === 'running')) return 'Синхронизация в процессе';
    if (!state.connectors.find(source => source.id === item.connectorId)?.enabled) return 'Источник синхронизации отключен';
    return statusNames[item.status];
  }
  const genericModal = !!modal && modal.kind !== 'connection' && modal.kind !== 'rule' && modal.kind !== 'deletion-policy';
  const titles = { 'token-confirm': 'Создать новый Auth-токен?', token: 'Новый демонстрационный Auth-токен', disable: 'Отключить синхронизацию?', enable: 'Включить синхронизацию?', 'delete-connector': 'Удалить коннектор?', groups: 'Управление группами LDAP', 'delete-rule': 'Удалить правило?', run: 'Запустить синхронизацию каталога?', operation: operation?.status === 'running' ? operation.kind === 'connector' ? 'Синхронизация каталога' : 'Применение правила' : 'Результат операции', history: operation?.status === 'running' ? 'Применение правила' : 'Результаты синхронизации' };

  return <Box sx={{ maxWidth: 1120 }}>
    <Stack component="section" aria-labelledby="sync-connectors-title" gap={2.5}>
      <Box>
        <Stack direction="row" gap={2} useFlexGap flexWrap="wrap" justifyContent="space-between" alignItems="center">
          <Typography component="h2" variant="h6" id="sync-connectors-title">LDAP-коннекторы</Typography>
          <Button variant="contained" startIcon={<AddOutlined />} onClick={() => open({ kind: 'connection', connector: { ...emptyConnector(), type: compatibleTypes(state.connectors)[0] ?? 'mts' }, creating: true })}>Добавить</Button>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>Синхронизация учётных записей из LDAP вашей компании с сотрудниками МТС Линк</Typography>
      </Box>
      <EmployeeDeletionPolicyInformer onEdit={() => open({ kind: 'deletion-policy' })} />
      {error && !modal && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
        {state.connectors.map(item => {
          const busy = busyConnector(state, item.id);
          const label = !item.enabled ? 'Отключен' : busy ? 'Синхронизация в процессе' : item.status === 'success' ? 'Синхронизировано' : item.status === 'problem' ? 'Проблема с синхронизацией' : 'Не синхронизировано';
          return <Paper key={item.id} variant="outlined" sx={{ p: 2, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <Stack direction="row" gap={1} alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
              <Typography variant="subtitle1" component="h3" sx={{ overflowWrap: 'anywhere' }}>{item.name}</Typography>
              <IconButton size="small" aria-label={`Действия коннектора: ${item.name}`} aria-haspopup="menu" aria-expanded={menu?.id === item.id} onClick={event => setMenu({ anchor: event.currentTarget, kind: 'connector', id: item.id })} sx={{ flexShrink: 0, mr: -.75, mt: -.75 }}><MoreVertOutlined fontSize="small" /></IconButton>
            </Stack>
            <Stack gap={.75} sx={{ '& .MuiButton-root': { typography: 'caption', fontWeight: 500 } }}>
              <Stack direction="row" gap={1} alignItems="flex-start" sx={{ color: !item.enabled || item.status === 'problem' && !busy ? 'warning.main' : busy ? 'info.main' : 'text.secondary' }}>
                <Box sx={{ display: 'inline-flex', pt: .125, color: item.enabled && !busy && item.status !== 'problem' ? 'text.primary' : 'inherit' }}><SsoIcon name={!item.enabled ? 'warning' : item.status === 'problem' && !busy ? 'syncProblem' : 'sync'} /></Box>
                <Typography variant="caption" title={item.lastSuccess ? `Последняя успешная синхронизация: ${syncDate(item.lastSuccess)}` : undefined} sx={{ minWidth: 0 }}>{label}{item.enabled && !busy && item.status === 'success' && item.lastSuccess ? ` ${syncDate(item.lastSuccess)}` : ''}</Typography>
              </Stack>
              {busy && <LinearProgress aria-label="Выполнение синхронизации каталога" sx={{ ml: 3.25 }} />}
              <Stack direction="row" gap={1} alignItems="center" sx={{ color: 'text.primary' }}><SsoIcon name="directory" /><Typography variant="caption" color="text.secondary">{connectorTypes[item.type]} · {item.provider}</Typography></Stack>
              <Stack direction="row" gap={1} alignItems="center" sx={{ color: 'text.primary' }}><SsoIcon name="token" /><Typography variant="caption" color="text.secondary">Токен активен до {syncDate(item.tokenExpires)} · демо</Typography></Stack>
              <Stack direction="row" gap={1} alignItems="center" sx={{ color: 'text.primary' }}><SsoIcon name="people" /><Typography variant="caption" color="text.secondary">Групп синхронизации: {item.groupIds.length}</Typography></Stack>
              {!item.groupIds.length && <Button size="small" disabled={busy} startIcon={<SsoIcon name="groupAdd" />} sx={{ alignSelf: 'flex-start', minHeight: 24, p: 0, justifyContent: 'flex-start', '& .MuiButton-startIcon': { ml: 0, mr: 1 } }} onClick={() => showGroups(item)}>Добавить группы синхронизации</Button>}
              {busy && <Button size="small" sx={{ alignSelf: 'flex-start', minHeight: 24, py: 0, ml: 3.25 }} onClick={() => open({ kind: 'operation', id: state.operations.find(operation => operation.connectorId === item.id && operation.status === 'running')!.id })}>Ход выполнения</Button>}
              {!busy && state.operations.some(operation => operation.connectorId === item.id && operation.kind === 'connector') && <Button size="small" sx={{ alignSelf: 'flex-start', minHeight: 24, py: 0, ml: 3.25 }} onClick={() => open({ kind: 'operation', id: state.operations.find(operation => operation.connectorId === item.id && operation.kind === 'connector')!.id })}>Результат синхронизации</Button>}
            </Stack>
          </Paper>;
        })}
      </Box>
      {!state.connectors.length && <Paper variant="outlined" sx={{ p: 3 }}><Typography color="text.secondary">Коннекторы не добавлены. Добавьте источник каталога для настройки синхронизации.</Typography></Paper>}
    </Stack>
    <Box component="section" aria-labelledby="sync-rules-title" sx={{ mt: 4 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" gap={2} sx={{ mb: 2 }}><Typography component="h2" variant="h6" id="sync-rules-title">Правила</Typography>
        <Button variant="outlined" startIcon={<AddOutlined />} onClick={() => open({ kind: 'rule', rule: emptyRule() })}>Добавить</Button></Stack>
      <TableContainer component={Paper} variant="outlined"><Table size="small" aria-label="Правила синхронизации" sx={{ minWidth: 640, '& .MuiTableCell-root:first-of-type': { minWidth: 280, width: '45%' }, '& tbody .MuiTableCell-root': { verticalAlign: 'top', py: 1.25, px: 2 } }}>
        <TableHead><TableRow><TableCell>Правило</TableCell><TableCell>Состояние</TableCell><TableCell>Обновлено</TableCell><TableCell align="right">Действия</TableCell></TableRow></TableHead>
        <TableBody>{state.rules.map(item => {
          const label = ruleStatus(item);
          const disabled = !state.connectors.find(source => source.id === item.connectorId)?.enabled;
          return <TableRow key={item.id} hover><TableCell>
            <Stack direction="row" gap={1} alignItems="flex-start" sx={{ minHeight: 28 }}><Box sx={{ display: 'inline-flex', alignItems: 'center', minHeight: 28, color: 'success.main' }}><SsoIcon name="group" /></Box><Typography variant="body2" sx={{ py: .5, minWidth: 0, overflowWrap: 'anywhere' }}>{item.name}</Typography></Stack>
            <Stack direction="row" gap={1} alignItems="flex-start" sx={{ mt: .25, color: 'text.secondary' }}>
              <SsoIcon name="relation" />
              <Typography variant="caption" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>{targetTypes[item.targetType]} «{groups.find(group => group.id === item.targetId)?.name ?? 'Назначение не выбрано'}»</Typography>
            </Stack>
          </TableCell><TableCell><Box sx={{ display: 'flex', alignItems: 'center', minHeight: 28 }}><Chip label={label} size="small" variant="filled" color={disabled ? 'warning' : label === 'Синхронизация в процессе' || item.status === 'ready' ? 'info' : item.status === 'active' ? 'success' : item.status === 'error' ? 'error' : 'default'} /></Box></TableCell>
            <TableCell sx={{ whiteSpace: 'nowrap' }}><Box sx={{ display: 'flex', alignItems: 'center', minHeight: 28 }}>{syncDate(item.updated)}</Box></TableCell><TableCell align="right"><IconButton size="small" aria-label={`Действия правила: ${item.name}`} aria-haspopup="menu" aria-expanded={menu?.id === item.id} onClick={event => setMenu({ anchor: event.currentTarget, kind: 'rule', id: item.id })}><MoreVertOutlined fontSize="small" /></IconButton></TableCell></TableRow>;
        })}{!state.rules.length && <TableRow><TableCell colSpan={4} sx={{ py: 4, textAlign: 'center', color: 'text.secondary' }}>Правила не добавлены</TableCell></TableRow>}</TableBody>
      </Table></TableContainer>
    </Box>
    <Menu open={!!menu && active} anchorEl={menu?.anchor} onClose={() => setMenu(null)}>
      {menu?.kind === 'connector' && menuConnector ? [
        <MenuItem key="copy" onClick={() => { void copy(menuConnector.id); setMenu(null); }}>Копировать ID коннектора</MenuItem>,
        <MenuItem key="token" disabled={busyConnector(state, menuConnector.id)} onClick={() => open({ kind: 'token-confirm', id: menuConnector.id })}>Новый Auth-токен</MenuItem>,
        <MenuItem key="run" disabled={!menuConnector.enabled || busyConnector(state, menuConnector.id)} onClick={() => open({ kind: 'run', id: menuConnector.id })}>Запустить синхронизацию</MenuItem>,
        <MenuItem key="edit" disabled={busyConnector(state, menuConnector.id)} onClick={() => open({ kind: 'connection', connector: menuConnector, creating: false })}>Изменить данные подключения</MenuItem>,
        <MenuItem key="disable" disabled={busyConnector(state, menuConnector.id)} onClick={() => open({ kind: menuConnector.enabled ? 'disable' : 'enable', id: menuConnector.id })}>{menuConnector.enabled ? 'Отключить синхронизацию' : 'Включить синхронизацию'}</MenuItem>,
        <MenuItem key="groups" disabled={busyConnector(state, menuConnector.id)} onClick={() => showGroups(menuConnector)}>Управление группами LDAP</MenuItem>,
        <MenuItem key="delete" disabled={busyConnector(state, menuConnector.id)} sx={{ color: 'error.main' }} onClick={() => open({ kind: 'delete-connector', id: menuConnector.id })}>Удалить коннектор</MenuItem>,
      ] : menuRule ? [
        <MenuItem key="results" onClick={() => { setHistoryId(''); open({ kind: 'history', id: menuRule.id }); }}>Результаты синхронизации</MenuItem>,
        <MenuItem key="edit" disabled={busyConnector(state, menuRule.connectorId)} onClick={() => open({ kind: 'rule', rule: menuRule })}>Изменить правило</MenuItem>,
        <MenuItem key="delete" disabled={busyConnector(state, menuRule.connectorId)} sx={{ color: 'error.main' }} onClick={() => open({ kind: 'delete-rule', id: menuRule.id })}>Удалить правило</MenuItem>,
      ] : null}
    </Menu>
    {modal?.kind === 'connection' && <ConnectorDialog initial={modal.connector} creating={modal.creating} state={state} open={active} onClose={close} onSave={value => {
      setState(previous => ({ ...previous, connectors: modal.creating ? [...previous.connectors, value] : previous.connectors.map(item => item.id === value.id ? value : item) }));
      close(); notify('Данные подключения сохранены в прототипе');
    }} />}
    {modal?.kind === 'rule' && <Box sx={{ display: active ? 'contents' : 'none' }}><SsoSyncRuleDialog key={modal.rule.id} initial={modal.rule} state={state} employees={employees} groups={groups} open={active} onClose={close} onApply={apply} onSave={value => {
      setState(previous => ({ ...previous, rules: previous.rules.some(item => item.id === value.id) ? previous.rules.map(item => item.id === value.id ? value : item) : [...previous.rules, value] })); close(); notify('Черновик правила сохранён');
    }} /></Box>}
    {modal?.kind === 'deletion-policy' && <EmployeeDeletionPolicyDialog open={active} onClose={close} notify={notify} />}
    <Dialog open={genericModal && active} onClose={close} maxWidth={false} aria-labelledby="sync-action-title" slotProps={{ paper: { sx: syncPaper } }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1} sx={{ p: 3, pb: 2, flexShrink: 0 }}>
        <DialogTitle id="sync-action-title" sx={{ p: 0, minWidth: 0, flex: '1 1 auto', overflowWrap: 'anywhere' }}>{genericModal ? titles[modal.kind] : ''}</DialogTitle><IconButton aria-label="Закрыть" onClick={close} sx={{ mt: -.75, flexShrink: 0 }}><CloseOutlined /></IconButton>
      </Stack>
      <DialogContent dividers sx={{ minHeight: 0 }}><Stack gap={2}>
        {error && <Alert severity="error">{error}</Alert>}
        {connector && modal?.kind !== 'operation' && <Typography variant="subtitle1">{connector.name}</Typography>}
        {modal?.kind === 'token-confirm' && <Typography variant="body2">Предыдущий демонстрационный токен коннектора будет заменён. Новый токен будет показан один раз. Реальные учётные данные не создаются.</Typography>}
        {modal?.kind === 'token' && <><Alert severity="info">Скопируйте демонстрационный токен до закрытия окна. Его текст не сохраняется и не используется для аутентификации.</Alert>
          <TextField label="Демонстрационный Auth-токен" value={modal.token ?? ''} fullWidth slotProps={{ input: { readOnly: true } }} /><Button startIcon={<ContentCopyOutlined />} sx={{ alignSelf: 'flex-start' }} onClick={() => void copy(modal.token ?? '')}>Копировать токен</Button></>}
        {(modal?.kind === 'disable' || modal?.kind === 'enable') && <Typography variant="body2">{modal.kind === 'disable' ? 'Новые операции и применение связанных правил будут недоступны. Существующие назначения сотрудников сохранятся.' : 'Источник снова станет доступен для ручных операций. Автоматическое применение правил не запускается.'}</Typography>}
        {modal?.kind === 'delete-connector' && <><Alert severity="warning">Связанные правила сохранятся без доступного источника. Состав групп и сотрудники не удаляются. Сохранённые результаты останутся доступны.</Alert>
          <Typography variant="subtitle1">Затронутые правила</Typography>{state.rules.filter(item => item.connectorId === connector?.id).map(item => <Typography key={item.id} variant="body2">{item.name}</Typography>)}
          {!state.rules.some(item => item.connectorId === connector?.id) && <Typography variant="body2" color="text.secondary">Связанных правил нет</Typography>}</>}
        {modal?.kind === 'delete-rule' && <><Typography variant="body2">Правило «{rule?.name}» будет удалено. Уже применённые назначения и сотрудники сохранятся; автоматическое исключение не выполняется.</Typography><Typography variant="body2" color="text.secondary">История операций сохраняется до сброса демонстрации.</Typography></>}
        {modal?.kind === 'groups' && <><Typography variant="body2" color="text.secondary">Выберите группы из демонстрационного каталога LDAP. Изменение списка не запускает применение правил.</Typography>
          <List disablePadding aria-label="Группы LDAP">{directoryGroups.map(group => <ListItemButton key={group.id} role="checkbox" aria-checked={selectedGroups.includes(group.id)} aria-label={group.name} onClick={() => setSelectedGroups(previous => previous.includes(group.id) ? previous.filter(id => id !== group.id) : [...previous, group.id])}>
            <Checkbox checked={selectedGroups.includes(group.id)} tabIndex={-1} slotProps={{ input: { 'aria-hidden': true } }} sx={{ pointerEvents: 'none', mr: 1 }} /><ListItemText primary={group.name} />
          </ListItemButton>)}</List></>}
        {modal?.kind === 'run' && <Alert severity="info">Будет выполнено демонстрационное чтение каталога без подключения к LDAP. Состав групп не изменится: каждое правило применяется отдельно после предварительного просмотра.</Alert>}
        {(modal?.kind === 'operation' || modal?.kind === 'history') && <>
          {modal.kind === 'history' && history.length > 0 && <TextField select fullWidth label="Операция" value={operation?.id ?? ''} onChange={event => setHistoryId(event.target.value)}>{history.map(item => <MenuItem key={item.id} value={item.id}>{syncDate(item.started)} · {item.status === 'running' ? 'В процессе' : item.status === 'success' ? 'Успешно' : item.status === 'partial' ? 'Частично' : 'Ошибка'} · {item.id.slice(0, 8)}</MenuItem>)}</TextField>}
          {!operation && <Typography variant="body2" color="text.secondary">Сохранённых результатов пока нет. Проверьте и примените правило, чтобы получить результат выполнения.</Typography>}
          {operation?.status === 'running' && <><Typography variant="subtitle1">Синхронизация в процессе</Typography><LinearProgress variant="determinate" value={Math.min(95, Math.max(0, (clock - operation.started) / 24))} aria-label="Ход применения правила" />
            <Alert severity="info">Вы можете закрыть окно или перейти в другой раздел — операция продолжится. Статус и результат будут доступны в разделе синхронизации.</Alert>
            <Typography variant="body2" color="text.secondary">Демонстрационная операция. Изменения применяются только после завершения проверок.</Typography></>}
          {operation && operation.status !== 'running' && (operation.result ? <SsoSyncResults key={operation.id} result={{ ...operation.result, date: operation.finished ?? operation.started }} mode={operation.status} message={operation.message} /> : <Alert severity={operation.status === 'success' ? 'success' : 'error'}>{operation.message}</Alert>)}
        </>}
      </Stack></DialogContent>
      <DialogActions sx={syncFooter}>
        {modal && ['token-confirm', 'disable', 'enable', 'delete-connector', 'delete-rule', 'groups', 'run'].includes(modal.kind) ? <>
          <Button onClick={close}>Отмена</Button><Button variant="contained" color={modal.kind.startsWith('delete') ? 'error' : 'primary'} onClick={() => {
            if (!('id' in modal)) return;
            if (modal.kind === 'token-confirm' && connector && !busyConnector(state, connector.id)) {
              setState(previous => ({ ...previous, connectors: previous.connectors.map(item => item.id === connector.id ? { ...item, tokenRevision: item.tokenRevision + 1, tokenExpires: Date.now() + 365 * 86400000 } : item) }));
              open({ kind: 'token', id: connector.id, token: `demo_auth_${newSyncId()}` }); return;
            }
            if (modal.kind === 'run') { const next = startConnector(state, modal.id); if (typeof next === 'string') { setError(next); return; } setState(next); open({ kind: 'operation', id: next.operations[0].id }); return; }
            if (connector && busyConnector(state, connector.id)) { setError('Дождитесь завершения операции'); return; }
            if (modal.kind === 'delete-connector') setState(previous => ({ ...previous, connectors: previous.connectors.filter(item => item.id !== modal.id) }));
            if (modal.kind === 'disable' || modal.kind === 'enable') setState(previous => ({ ...previous, connectors: previous.connectors.map(item => item.id === modal.id ? { ...item, enabled: modal.kind === 'enable' } : item) }));
            if (modal.kind === 'groups') setState(previous => ({ ...previous, connectors: previous.connectors.map(item => item.id === modal.id ? { ...item, groupIds: selectedGroups } : item) }));
            if (modal.kind === 'delete-rule') {
              if (rule && busyConnector(state, rule.connectorId)) { setError('Дождитесь завершения операции'); return; }
              setState(previous => ({ ...previous, rules: previous.rules.filter(item => item.id !== modal.id) }));
            }
            close(); notify('Изменения сохранены в прототипе');
          }}>{modal.kind.startsWith('delete') ? 'Удалить' : modal.kind === 'groups' ? 'Сохранить' : modal.kind === 'run' ? 'Запустить' : 'Подтвердить'}</Button>
        </> : <Button onClick={close}>{operation?.status === 'running' ? 'Вернуться в раздел синхронизации' : 'Закрыть'}</Button>}
      </DialogActions>
    </Dialog>
  </Box>;
}

function ConnectorDialog({ initial, creating, state, open, onClose, onSave }: { initial: Connector; creating: boolean; state: SyncState; open: boolean; onClose: () => void; onSave: (connector: Connector) => void }) {
  const [draft, setDraft] = useState(() => structuredClone(initial));
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const set = <K extends keyof Connector>(key: K, value: Connector[K]) => setDraft(previous => ({ ...previous, [key]: value }));
  const allowed = compatibleTypes(state.connectors, creating ? undefined : draft.id);
  return <Dialog open={open} onClose={onClose} maxWidth={false} aria-labelledby="sync-connection-title" slotProps={{ paper: { sx: syncPaper } }}>
    <Box component="form" noValidate sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }} onSubmit={event => {
      event.preventDefault(); const failure = connectorError(draft, state, password); if (failure) { setError(failure); return; }
      if (busyConnector(state, draft.id)) { setError('Дождитесь завершения операции'); return; }
      onSave({ ...draft, name: draft.name.trim(), host: draft.host.trim(), domain: draft.domain.trim(), login: draft.login.trim(), baseFilter: draft.baseFilter.trim(), passwordConfigured: draft.passwordConfigured || !!password.trim() }); setPassword('');
    }}>
      <DialogTitle id="sync-connection-title" sx={{ flexShrink: 0 }}>Данные подключения для синхронизации пользователей</DialogTitle>
      <DialogContent dividers sx={{ minHeight: 0, '& .MuiInputLabel-root': { mb: .75 } }}><Stack gap={2}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField label="Название коннектора" fullWidth required value={draft.name} onChange={event => set('name', event.target.value)} />
        <Tooltip title="Можно добавлять коннектор только того типа, который уже используется"><Box><TextField select fullWidth label="Тип коннектора" disabled={!creating} value={draft.type} onChange={event => set('type', event.target.value as Connector['type'])} helperText={state.connectors.length ? 'Можно добавлять коннектор только того типа, который уже используется' : 'Тип задаётся первым коннектором. Матрица дополнительных локальных типов не определена.'}>
          {Object.entries(connectorTypes).map(([id, label]) => <MenuItem key={id} value={id} disabled={!allowed.includes(id as Connector['type'])}>{label}</MenuItem>)}
        </TextField></Box></Tooltip>
        <TextField select fullWidth label="SSO провайдер" value={draft.provider} onChange={event => set('provider', event.target.value)} helperText="Показан провайдер из согласованного примера; полный каталог провайдеров не определён.">
          {[...new Set(['FreeIPA (Ald Pro)', initial.provider])].map(provider => <MenuItem key={provider} value={provider}>{provider}</MenuItem>)}
        </TextField>
        <Stack direction={{ xs: 'column', sm: 'row' }} gap={2}>
          <TextField fullWidth required label="Адрес сервера LDAP (без протокола)" value={draft.host} onChange={event => set('host', event.target.value)} />
          <TextField fullWidth required label="Порт" value={draft.port} onChange={event => set('port', event.target.value)} slotProps={{ htmlInput: { inputMode: 'numeric' } }} sx={{ maxWidth: { sm: 180 } }} />
        </Stack>
        <Stack direction={{ xs: 'column', sm: 'row' }} gap={2}>
          <TextField select fullWidth label="Версия протокола LDAP" value={draft.ldapVersion}><MenuItem value="3">3</MenuItem></TextField>
          <TextField select fullWidth label="Шифрование" value={draft.encryption} helperText="Только демонстрационный вариант из примера"><MenuItem value="none">Не использовать</MenuItem></TextField>
        </Stack>
        <TextField fullWidth required label="Домен LDAP" value={draft.domain} onChange={event => set('domain', event.target.value)} />
        <TextField fullWidth required label="Базовый фильтр" value={draft.baseFilter} onChange={event => set('baseFilter', event.target.value)} helperText="Метаданные подключения; произвольные LDAP-запросы в прототипе не выполняются." />
        <Box><FormControlLabel control={<Switch checked={draft.referrals} onChange={(_, checked) => set('referrals', checked)} />} label="Следовать по ссылкам" />
          <Typography variant="body2" color="text.secondary">Автоматически следовать по ссылкам, возвращаемым сервером LDAP</Typography></Box>
        <TextField fullWidth required label="Логин LDAP" value={draft.login} onChange={event => set('login', event.target.value)} autoComplete="off" />
        <TextField fullWidth label="Пароль" type={visible ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} autoComplete="new-password" required={!draft.passwordConfigured}
          helperText={draft.passwordConfigured ? 'Пароль задан. Оставьте поле пустым, чтобы сохранить его признак.' : 'Введите демонстрационный пароль'}
          slotProps={{ input: { endAdornment: <InputAdornment position="end"><IconButton aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'} onClick={() => setVisible(value => !value)}>{visible ? <VisibilityOffOutlined /> : <VisibilityOutlined />}</IconButton></InputAdornment> } }} />
      </Stack></DialogContent>
      <DialogActions sx={syncFooter}><Button onClick={onClose}>Отмена</Button><Button variant="contained" type="submit">Сохранить</Button></DialogActions>
    </Box>
  </Dialog>;
}
