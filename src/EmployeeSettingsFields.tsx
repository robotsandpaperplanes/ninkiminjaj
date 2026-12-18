import { FormControlLabel, MenuItem, Switch } from '@mui/material';
import { TextField } from './app/ModeVisibility';
import type { EmployeeSettings } from './employee-data';
import { meetingPreferenceLabels, recordingAccessLabels } from './group-model';

export const employeeSettingLabels: Record<keyof EmployeeSettings, string> = {
  ...meetingPreferenceLabels,
  autoTranscript: 'Запускать текстовую расшифровку при старте мероприятия',
};

export function EmployeeSettingInput({ setting, value, onChange, disabled = false }: {
  setting: keyof EmployeeSettings;
  value: EmployeeSettings[keyof EmployeeSettings];
  onChange: (value: EmployeeSettings[keyof EmployeeSettings]) => void;
  disabled?: boolean;
}) {
  const label = employeeSettingLabels[setting];
  if (setting === 'recordingAccess') {
    return <TextField select size="small" disabled={disabled} label={label} value={typeof value === 'string' ? value : ''}
      onChange={event => onChange(event.target.value as EmployeeSettings['recordingAccess'])} sx={{ width: '100%', maxWidth: 320 }}>
      {Object.entries(recordingAccessLabels).map(([key, title]) => <MenuItem key={key} value={key}>{title}</MenuItem>)}
    </TextField>;
  }
  return <FormControlLabel label={label} disabled={disabled}
    control={<Switch checked={value === true} onChange={event => onChange(event.target.checked)} />} />;
}
