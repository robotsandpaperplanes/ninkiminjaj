import ServerPageLayout from './ServerPageLayout';
import { useState } from 'react';
import { Alert, Button, FormControlLabel, Stack, Switch, Typography } from '@mui/material';
import { AdministrationDemo, AdministrationDialog, DataNotice, SettingsCard, type DemoScenario } from './AdministrationShared';
import { useStoredState } from './shared';

type SecurityConfiguration = { version: number; signup: boolean; sso: boolean };
const seed = (): SecurityConfiguration => ({ version: 1, signup: true, sso: false });
function restore(value: SecurityConfiguration) {
  if (typeof value.signup !== 'boolean' || typeof value.sso !== 'boolean') throw new Error('Invalid security configuration');
  return { version: 1, signup: value.signup, sso: value.sso };
}
export default function Security({ notify }: { notify: (message: string) => void }) {
  const [saved, setSaved] = useStoredState('mts-link-on-prem-security-v1', seed, restore);
  const [draft, setDraft] = useState(saved);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const [scenario, setScenario] = useState<DemoScenario>('success');
  const dirty = saved.signup !== draft.signup || saved.sso !== draft.sso;
  const available = scenario !== 'unavailable' && scenario !== 'loading';
  return <ServerPageLayout title="Безопасность" caption="Регистрация и вход в систему"><DataNotice scenario={scenario} />{available && <Stack gap={3}><Typography component="h2" variant="h6">Регистрация и вход в систему</Typography>{([['signup', 'Страница свободной регистрации аккаунта /signup', 'Возможность для любого пользователя создать аккаунт в системе'], ['sso', 'Вход через SSO', 'Возможность входить в систему с помощью логина SSO. Параметры провайдера здесь не настраиваются.']] as const).map(([key, title, helper]) => <Stack key={key} direction="row" alignItems="flex-start" justifyContent="space-between" gap={3}><Stack gap={.5}><Typography>{title}</Typography><Typography variant="body2" color="text.secondary">{helper}</Typography></Stack><Switch checked={draft[key]} onChange={(_, checked) => setDraft({ ...draft, [key]: checked })} slotProps={{ input: { 'aria-label': title } }} sx={{ mt: -.75, flexShrink: 0 }} /></Stack>)}{dirty && <Alert severity="info">Есть несохранённые изменения</Alert>}<Stack direction="row" gap={1}><Button variant="contained" disabled={!dirty} onClick={() => { setConfirm(true); setError(''); }}>Сохранить</Button><Button disabled={!dirty} onClick={() => setDraft(saved)}>Отмена</Button></Stack></Stack>}
    <AdministrationDialog title="Сохранить настройки входа?" open={confirm} onClose={() => setConfirm(false)} actions={<Button variant="contained" onClick={() => { if (scenario === 'error') { setError('Не удалось сохранить настройки. Текущая конфигурация не изменена. Повторите попытку в обычном режиме.'); return; } setSaved({ ...draft }); setConfirm(false); notify('Настройки безопасности сохранены в прототипе'); }}>Подтвердить</Button>}><Stack gap={2}>{error && <Alert severity="error">{error}</Alert>}<Typography>Свободная регистрация: {draft.signup ? 'Включена' : 'Выключена'}</Typography><Typography>Вход через SSO: {draft.sso ? 'Включён' : 'Выключен'}</Typography><Alert severity="info">Изменения сохраняются только в демонстрации и не влияют на реальный вход в систему.</Alert></Stack></AdministrationDialog>
    <AdministrationDemo scenario={scenario} onChange={value => { setScenario(value); setConfirm(false); setError(''); }} onReset={() => { const initial = seed(); setSaved(initial); setDraft(initial); setConfirm(false); setError(''); setScenario('success'); }} />
  </ServerPageLayout>;
}
