import { useState } from 'react';
import { Alert, Box, Button, Chip, Divider, Stack, Typography } from '@mui/material';
import { EmployeeSettingInput, employeeSettingLabels } from '../EmployeeSettingsFields';
import type { Employee, EmployeeSettings } from '../employee-data';
import { recordingAccessLabels } from '../group-model';
import { SettingsSection } from '../shared/admin-ui';
import type { EmployeePreference, PreferenceValue } from './employee-access';

export function preferenceLabel(value: PreferenceValue | undefined) {
  if (value === undefined) return 'Не определено';
  if (typeof value === 'boolean') return value ? 'Включено' : 'Выключено';
  return value === 'organization' ? 'Всем из организации' : recordingAccessLabels[value];
}

export default function EmployeeProfileSettings({ employee, preferences, onSave }: {
  employee: Employee; preferences: readonly EmployeePreference[]; onSave: (settings: Partial<EmployeeSettings>) => void;
}) {
  const [draft, setDraft] = useState<Partial<EmployeeSettings>>(employee.individualSettings ?? {});
  const canEdit = employee.status === 'active' && employee.role !== 'guest';
  const dirty = preferences.some(item => draft[item.key] !== employee.individualSettings?.[item.key]);

  function change(key: keyof EmployeeSettings, value?: EmployeeSettings[keyof EmployeeSettings]) {
    setDraft(previous => {
      const next = { ...previous };
      if (value === undefined) delete next[key];
      else if (key === 'recordingAccess' && typeof value === 'string') next.recordingAccess = value;
      else if (key !== 'recordingAccess' && typeof value === 'boolean') next[key] = value;
      return next;
    });
  }

  return <SettingsSection title="Настройки встреч">
    <Alert severity="info">{canEdit
      ? 'Настройки сохраняются в профиле прототипа. Чтобы вернуться к общему значению, сбросьте индивидуальную настройку.'
      : 'Индивидуальные настройки встреч доступны для активных сотрудников организации.'}</Alert>
    <Stack gap={1.75} divider={<Divider flexItem />}>
      {preferences.map(item => {
        const individual = draft[item.key];
        const inherited = item.inherited;
        const initialValue = item.key === 'recordingAccess' && inherited === 'organization' ? undefined : inherited;
        return <Box key={item.key}>
          <Stack direction="row" flexWrap="wrap" useFlexGap gap={1} alignItems="center">
            <Typography component="h3" variant="subtitle2">{employeeSettingLabels[item.key]}</Typography>
            {individual !== undefined && <Chip size="small" color="info" label="Индивидуальная настройка" />}
          </Stack>
          <Typography variant="body2" color="text.secondary">Наследуется · {preferenceLabel(inherited)}</Typography>
          {item.sources.map(entry => <Typography key={entry.type + entry.id} display="block" variant="caption" color="text.secondary">
            {entry.name} · {preferenceLabel(entry.value)}
          </Typography>)}
          {item.conflict && <Typography variant="caption" display="block" color="warning.main">Источники задают разные значения.</Typography>}
          <Typography sx={{ mt: 0.5 }} variant="body2">Итог · {preferenceLabel(individual ?? inherited)}</Typography>
          {canEdit && <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} gap={1} sx={{ mt: 1 }}>
            {individual === undefined
              ? <Button size="small" onClick={() => change(item.key, initialValue as EmployeeSettings[keyof EmployeeSettings]
                ?? (item.key === 'recordingAccess' ? 'participants' : false))}>Задать индивидуально</Button>
              : <>
                <EmployeeSettingInput setting={item.key} value={individual} onChange={value => change(item.key, value)} />
                <Button size="small" onClick={() => change(item.key)}>Сбросить к унаследованному</Button>
              </>}
          </Stack>}
        </Box>;
      })}
    </Stack>
    {canEdit && <Stack direction="row" gap={1}>
      <Button variant="contained" disabled={!dirty} onClick={() => onSave(draft)}>Сохранить</Button>
      <Button disabled={!dirty} onClick={() => setDraft(employee.individualSettings ?? {})}>Отмена</Button>
    </Stack>}
  </SettingsSection>;
}
