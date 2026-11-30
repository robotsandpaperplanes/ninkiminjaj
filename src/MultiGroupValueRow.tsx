import { Typography } from '@mui/material';
import { ToggleRow } from './OrganizationControls';
import { PermissionRow } from './PermissionControl';
import type { PermissionState } from './multi-model';

export default function MultiGroupValueRow({ label, description, value, baseline, onChange, systemDefault = false, setting = false }: {
  label: string; description?: string; value: PermissionState; baseline: boolean;
  onChange: (value: PermissionState) => void; systemDefault?: boolean; setting?: boolean;
}) {
  if (systemDefault) return <ToggleRow label={label} description={description} checked={value === 'allow'}
    onChange={checked => onChange(checked ? 'allow' : 'deny')} />;
  return <>
    <PermissionRow label={label} description={description} value={value} onChange={onChange} setting={setting} />
    {value === 'unset' && <Typography variant="caption" color="text.secondary">
      По умолчанию: {setting ? (baseline ? 'Включено' : 'Выключено') : (baseline ? 'Разрешено' : 'Запрещено')}
    </Typography>}
  </>;
}
