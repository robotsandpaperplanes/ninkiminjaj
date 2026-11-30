import { useState } from 'react';
import { Alert, Autocomplete, Box, Button, DialogActions, DialogContent, DialogTitle, Divider, IconButton, MenuItem, Stack, Step, StepLabel, Stepper, Typography } from '@mui/material';
import { AddOutlined, ArrowBackOutlined, CloseOutlined, DeleteOutline } from '@mui/icons-material';
import { Dialog, TextField } from './app/ModeVisibility';
import type { Group } from './data';
import type { Employee } from './employee-data';
import { conditionError, directoryGroups, newCondition, previewRule, ruleError, targetTypes, type Rule, type SyncResult, type SyncState } from './sso-sync-model';
import SsoSyncResults from './SsoSyncResults';
import { SsoOption } from './SsoVisuals';

export const syncPaper = { m: { xs: 2, sm: '40px' }, width: 800, maxWidth: 'calc(100% - 32px)', maxHeight: 'calc(100dvh - 80px)' };
export const syncFooter = { p: 2.5, flexShrink: 0, borderTop: 1, borderColor: 'divider', gap: 1 };

export default function SsoSyncRuleDialog({ initial, state, employees, groups, open, onClose, onSave, onApply }: {
  open: boolean; initial: Rule; state: SyncState; employees: Employee[]; groups: Group[]; onClose: () => void;
  onSave: (rule: Rule) => void; onApply: (result: SyncResult) => string;
}) {
  const [rule, setRule] = useState(() => structuredClone(initial));
  const [result, setResult] = useState<SyncResult | null>(null);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const connector = state.connectors.find(item => item.id === rule.connectorId);
  const targets = groups.filter(group => !group.systemGroup && !group.kind);
  const set = <K extends keyof Rule>(key: K, value: Rule[K]) => { setRule(previous => ({ ...previous, [key]: value })); setError(''); };
  const busy = state.operations.some(operation => operation.status === 'running' && (operation.ruleId === rule.id || operation.connectorId === rule.connectorId));
  return <Dialog open={open} onClose={onClose} maxWidth={false} aria-labelledby="sync-rule-title" slotProps={{ paper: { sx: syncPaper } }}>
    <Box sx={{ p: 3, pb: 2, flexShrink: 0 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1}>
        <DialogTitle id="sync-rule-title" sx={{ p: 0, minWidth: 0, flex: '1 1 auto', overflowWrap: 'anywhere' }}>{result ? 'Что изменится' : state.rules.some(item => item.id === initial.id) ? 'Изменить правило синхронизации' : 'Новое правило синхронизации'}</DialogTitle>
        <IconButton aria-label="Закрыть" onClick={onClose} sx={{ mt: -.75, flexShrink: 0 }}><CloseOutlined /></IconButton>
      </Stack>
      <Stepper activeStep={result ? 1 : 0} sx={{ mt: 2 }}><Step><StepLabel>Настройка</StepLabel></Step><Step><StepLabel>Проверка</StepLabel></Step></Stepper>
    </Box>
    <DialogContent dividers sx={{ minHeight: 0, '& .MuiInputLabel-root': { mb: .75 } }}>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {result ? <SsoSyncResults result={result} mode="preview" /> : <Stack gap={2}>
        <Box><Typography variant="subtitle1">Правило, источник и назначение</Typography>
          <Typography variant="body2" color="text.secondary">Назначения обновляются в разделе «Группы (мульти)». Ручные назначения и права группы сохраняются.</Typography></Box>
        <TextField label="Название правила" fullWidth required value={rule.name} onChange={event => set('name', event.target.value)} error={submitted && !rule.name.trim()} />
        <TextField select fullWidth label="Источник каталога" required value={rule.connectorId} onChange={event => set('connectorId', event.target.value)}>
          <MenuItem value="" disabled>Выберите источник</MenuItem>
          {state.connectors.map(item => <MenuItem key={item.id} value={item.id}><SsoOption icon="directory">{item.name}{!item.enabled ? ' · отключен' : ''}</SsoOption></MenuItem>)}
        </TextField>
        {connector && !connector.enabled && <Alert severity="warning">Источник синхронизации отключен. Предварительный просмотр и применение недоступны.</Alert>}
        <Stack direction={{ xs: 'column', sm: 'row' }} gap={2}>
          <TextField select fullWidth label="Тип сущности" value={rule.targetType} onChange={event => { set('targetType', event.target.value as Rule['targetType']); set('targetId', ''); }}>
            {Object.entries(targetTypes).map(([id, label]) => <MenuItem key={id} value={id}><SsoOption icon={id as Rule['targetType']}>{label}</SsoOption></MenuItem>)}
          </TextField>
          <Autocomplete disablePortal fullWidth disabled={rule.targetType !== 'group'} options={rule.targetType === 'group' ? targets : []} getOptionLabel={group => group.name}
            value={targets.find(group => group.id === rule.targetId) ?? null} isOptionEqualToValue={(a, b) => a.id === b.id} onChange={(_, value) => set('targetId', value?.id ?? '')}
            noOptionsText="Группы не найдены" renderInput={params => <TextField {...params} label="Целевая сущность" required />} />
        </Stack>
        {rule.targetType !== 'group' && <Alert severity="info">В текущем Cloud-прототипе нет каталога {rule.targetType === 'channel' ? 'каналов' : 'групповых чатов'}. Выбор назначения и применение недоступны. Для синхронизации выберите группу.</Alert>}
        <Stack direction={{ xs: 'column', sm: 'row' }} gap={2}>
          <TextField select fullWidth label="Режим управления составом" value={rule.mode}><MenuItem value="mixed"><SsoOption icon="group">Смешанный</SsoOption></MenuItem></TextField>
          <TextField select fullWidth label="Применение условий" value={rule.logic} onChange={event => set('logic', event.target.value as Rule['logic'])}><MenuItem value="and"><SsoOption icon="and">И / AND</SsoOption></MenuItem><MenuItem value="or"><SsoOption icon="or">ИЛИ / OR</SsoOption></MenuItem></TextField>
        </Stack>
        <Divider /><Typography variant="subtitle1">Условия</Typography>
        {!rule.conditions.length && <Typography variant="body2" color="text.secondary">Добавьте условие принадлежности к группе AD или сравнения атрибута LDAP.</Typography>}
        {rule.conditions.map((condition, index) => {
          const update = (patch: Partial<typeof condition>) => set('conditions', rule.conditions.map(item => item.id === condition.id ? { ...item, ...patch } : item));
          const invalid = submitted ? conditionError(condition, connector) : '';
          return <Box key={condition.id} sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 1.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}><Typography variant="subtitle1"><SsoOption icon={condition.type === 'group' ? 'people' : 'attribute'}>Условие {index + 1}</SsoOption></Typography>
              <IconButton size="small" aria-label={`Удалить условие ${index + 1}`} onClick={() => set('conditions', rule.conditions.filter(item => item.id !== condition.id))}><DeleteOutline fontSize="small" /></IconButton></Stack>
            <Stack gap={2}>
              <TextField select label="Тип условия" value={condition.type} onChange={event => update({ type: event.target.value as typeof condition.type })}><MenuItem value="group"><SsoOption icon="people">Группа AD</SsoOption></MenuItem><MenuItem value="attribute"><SsoOption icon="attribute">Атрибут LDAP</SsoOption></MenuItem></TextField>
              <Stack direction={{ xs: 'column', sm: 'row' }} gap={2}>
                {condition.type === 'group' ? <TextField select fullWidth label="Группа AD" value={condition.groupId} onChange={event => update({ groupId: event.target.value })}>
                  {directoryGroups.map(group => <MenuItem key={group.id} value={group.id} disabled={!connector?.groupIds.includes(group.id)}>{group.name}{!connector?.groupIds.includes(group.id) ? ' · не подключена' : ''}</MenuItem>)}
                </TextField> : <TextField select fullWidth label="Атрибут LDAP" value={condition.attribute} onChange={event => update({ attribute: event.target.value as typeof condition.attribute })}><MenuItem value="city">city</MenuItem><MenuItem value="dept">dept</MenuItem></TextField>}
                <TextField select fullWidth label="Сравнение" value={condition.operator} onChange={event => update({ operator: event.target.value as typeof condition.operator })}><MenuItem value="eq">{condition.type === 'group' ? 'Состоит в группе' : 'Равно'}</MenuItem><MenuItem value="neq">{condition.type === 'group' ? 'Не состоит в группе' : 'Не равно'}</MenuItem></TextField>
              </Stack>
              {condition.type === 'attribute' && <TextField fullWidth required label="Значение" value={condition.value} onChange={event => update({ value: event.target.value })} helperText="Демонстрационные значения: Санкт-Петербург, Москва, Казань; salt, sales, operations, support. Сравнение точное." />}
              {invalid && <Alert severity="error">{invalid}</Alert>}
            </Stack>
          </Box>;
        })}
        <Button startIcon={<AddOutlined />} onClick={() => set('conditions', [...rule.conditions, newCondition()])} sx={{ alignSelf: 'flex-start' }}>Добавить условие</Button>
      </Stack>}
    </DialogContent>
    <DialogActions sx={syncFooter}>
      {result ? <><Button startIcon={<ArrowBackOutlined />} onClick={() => { setResult(null); setError(''); }}>Назад</Button><Box sx={{ flex: 1 }} /><Button variant="contained" disabled={busy} onClick={() => { const failure = onApply(result); if (failure) setError(failure); }}>Применить</Button></>
        : <><Button onClick={onClose}>Отмена</Button><Button disabled={busy} onClick={() => {
          setSubmitted(true); const failure = ruleError(rule, state, groups, false); if (failure) { setError(failure); return; }
          onSave({ ...rule, name: rule.name.trim(), status: 'draft', updated: Date.now() });
        }}>Сохранить черновик</Button><Button variant="contained" disabled={busy} onClick={() => {
          setSubmitted(true); const preview = previewRule({ ...rule, name: rule.name.trim() }, state, employees, groups);
          if (typeof preview === 'string') setError(preview); else { setError(''); setResult(preview); }
        }}>Проверить и подтвердить</Button></>}
    </DialogActions>
  </Dialog>;
}
