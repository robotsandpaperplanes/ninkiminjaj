import AdminPageLayout from '../shared/AdminPageLayout';
import { useState } from 'react';
import { Button, FormControlLabel, MenuItem, Stack, Switch } from '@mui/material';
import { TextField } from '../app/ModeVisibility';
import { SettingsSection } from '../shared/admin-ui';
import { endpointErrors, endpointSeed, isEndpoint } from './remaining-model';
import { ResetFeature, useFeatureState } from './feature-state';

export default function EndpointPage({ kind, notify }: { kind: 'siem' | 'dlp'; notify: (message: string) => void }) {
  const name = kind.toUpperCase();
  const { state, save, reset } = useFeatureState(kind, endpointSeed, isEndpoint, notify);
  const [draft, setDraft] = useState(state);
  const [submitted, setSubmitted] = useState(false);
  const errors = endpointErrors(draft);
  const dirty = JSON.stringify(state) !== JSON.stringify(draft);
  return <AdminPageLayout title={`Настройки ${name}`} caption={kind === 'siem' ? 'Настройка отправки событий организации в вашу SIEM-систему' : 'Поддерживается интеграция с DLP-системами по протоколу ICAP'}><Stack gap={3} sx={{ maxWidth: 800 }}><SettingsSection title={`Подключение к ${name}`}><FormControlLabel control={<Switch checked={draft.enabled} onChange={(_, enabled) => setDraft({ ...draft, enabled })} />} label={`Включить интеграцию с ${name}`} /><TextField label="Адрес" disabled={!draft.enabled} value={draft.address} onChange={e => setDraft({ ...draft, address: e.target.value })} error={submitted && !!errors.address} helperText={submitted && errors.address || 'IP-адрес или имя сервера'} /><TextField label="Порт" disabled={!draft.enabled} value={draft.port} onChange={e => setDraft({ ...draft, port: e.target.value })} error={submitted && !!errors.port} helperText={submitted && errors.port || 'От 1 до 65535'} />{kind === 'dlp' && <TextField select label="Формат отправки логов" disabled={!draft.enabled} value={draft.format}><MenuItem value="Body">Body</MenuItem></TextField>}<Stack direction="row" gap={1} justifyContent="flex-end"><Button color="inherit" disabled={!dirty} onClick={() => { setDraft(state); setSubmitted(false); }}>Отмена</Button><Button variant="contained" disabled={!dirty} onClick={() => { setSubmitted(true); if (!errors.address && !errors.port) { save({ ...draft, address: draft.address.trim() }, `Настройки ${name} сохранены локально`); setDraft({ ...draft, address: draft.address.trim() }); setSubmitted(false); } }}>Сохранить</Button></Stack></SettingsSection></Stack><ResetFeature onReset={() => { setDraft(reset()); setSubmitted(false); }} /></AdminPageLayout>;
}
