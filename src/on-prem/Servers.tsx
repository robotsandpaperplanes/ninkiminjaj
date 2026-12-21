import ServerPageLayout from './ServerPageLayout';
import { useState } from 'react';
import { Alert, AlertTitle, Button, Chip, IconButton, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography } from '@mui/material';
import { AddOutlined, MoreVertOutlined } from '@mui/icons-material';
import { Menu, TextField } from '../app/ModeVisibility';
import { addServer, createServerRegistry, registryFQDN, restoreServerRegistry, serverError, serverRoles, type ServerEntry } from './servers-model';
import { AdministrationDemo, AdministrationDialog, DataNotice, SettingsCard, SettingValue, type DemoScenario } from './AdministrationShared';
import { useStoredState } from './shared';
const empty = { host: '', role: '', status: '', state: '' };
export default function Servers({ notify, onNetworkOpen }: { notify: (message: string) => void; onNetworkOpen: () => void }) {
  const [saved, setSaved] = useStoredState('mts-link-on-prem-servers-v1', createServerRegistry, restoreServerRegistry);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(empty);
  const [error, setError] = useState('');
  const [menu, setMenu] = useState<{ anchor: HTMLElement; server: ServerEntry } | null>(null);
  const [detail, setDetail] = useState<ServerEntry | null>(null);
  const [scenario, setScenario] = useState<DemoScenario>('success');
  const available = scenario !== 'unavailable' && scenario !== 'loading';
  const entry = { ...draft, host: draft.host.trim().toLowerCase() } as Omit<ServerEntry, 'id'>;
  const validation = serverError(entry, saved.servers);
  function save() {
    if (validation) { setError(validation); return; }
    if (scenario === 'error') { setError('Не удалось сохранить сервер. Реестр не изменён. Повторите попытку в обычном режиме.'); return; }
    setSaved(addServer(saved, entry)); setOpen(false); notify('Сервер добавлен в демонстрационный реестр');
  }
  return <ServerPageLayout title="Серверы и сеть" caption="Реестр серверов установки"><DataNotice scenario={scenario} />{available && <Stack gap={3}><Alert severity="info" action={<Button color="inherit" onClick={onNetworkOpen}>К сетевым настройкам</Button>} sx={{ '& .MuiAlert-action': { alignItems: 'center' }, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}><AlertTitle>Доменное имя</AlertTitle><Typography variant="body2">{registryFQDN}</Typography><Typography variant="body2">IP, домены продуктов и сертификаты настраиваются в разделе «Сетевые настройки».</Typography></Alert><SettingsCard title="Серверы" action={<Button variant="contained" startIcon={<AddOutlined />} onClick={() => { setDraft(empty); setError(''); setOpen(true); }}>Добавить сервер</Button>}><TableContainer component={Paper} variant="outlined"><Table size="small" aria-label="Реестр серверов" sx={{ minWidth: 760 }}><TableHead><TableRow>{['ID', 'Хост', 'Роль', 'Статус', 'Состояние', 'Действия'].map(label => <TableCell key={label} align={label === 'Действия' ? 'right' : 'left'} sx={label === 'Действия' ? { width: 64 } : undefined}>{label}</TableCell>)}</TableRow></TableHead><TableBody>{saved.servers.map(server => <TableRow key={server.id}><TableCell>{server.id}</TableCell><TableCell>{server.host}</TableCell><TableCell>{server.role}</TableCell><TableCell><Chip size="small" label={server.status} color={server.status === 'UP' ? 'success' : 'default'} variant="filled" /></TableCell><TableCell><Chip size="small" label={server.state} color={server.state === 'ACTIVE' ? 'success' : 'default'} /></TableCell><TableCell align="right"><Tooltip title="Действия сервера"><IconButton aria-label={`Действия сервера ${server.id}`} onClick={event => setMenu({ anchor: event.currentTarget, server })}><MoreVertOutlined /></IconButton></Tooltip></TableCell></TableRow>)}{!saved.servers.length && <TableRow><TableCell colSpan={6}>Серверы не добавлены</TableCell></TableRow>}</TableBody></Table></TableContainer></SettingsCard></Stack>}
    <Menu anchorEl={menu?.anchor} open={!!menu} onClose={() => setMenu(null)}><MenuItem onClick={() => { setDetail(menu!.server); setMenu(null); }}>Подробнее</MenuItem></Menu>
    <AdministrationDialog title="Добавить сервер" open={open} dirty={JSON.stringify(draft) !== JSON.stringify(empty)} onClose={() => setOpen(false)} actions={<Button variant="contained" onClick={save}>Сохранить</Button>}><Stack gap={2}>{error && <Alert severity="error">{error}</Alert>}<TextField label="Хост" value={draft.host} error={!!error && !draft.host.trim()} onChange={event => setDraft({ ...draft, host: event.target.value })} helperText="Полное доменное имя, например media.example.test" /><TextField select label="Роль" value={draft.role} onChange={event => setDraft({ ...draft, role: event.target.value })}>{serverRoles.map(role => <MenuItem key={role} value={role}>{role}</MenuItem>)}</TextField><TextField select label="Статус" value={draft.status} onChange={event => setDraft({ ...draft, status: event.target.value })}><MenuItem value="UP">UP</MenuItem></TextField><TextField select label="Состояние" value={draft.state} onChange={event => setDraft({ ...draft, state: event.target.value })}><MenuItem value="ACTIVE">ACTIVE</MenuItem></TextField></Stack></AdministrationDialog>
    <AdministrationDialog title="Сведения о сервере" open={!!detail} onClose={() => setDetail(null)}>{detail && <Stack gap={2}>{[['ID', detail.id], ['Хост', detail.host], ['Роль', detail.role], ['Статус', detail.status], ['Состояние', detail.state]].map(([label, value]) => <SettingValue key={label} label={String(label)} value={value} />)}</Stack>}</AdministrationDialog>
    <AdministrationDemo scenario={scenario} onChange={value => { setScenario(value); setOpen(false); setDetail(null); setMenu(null); }} onReset={() => { setSaved(createServerRegistry()); setOpen(false); setDetail(null); setMenu(null); setScenario('success'); }} />
  </ServerPageLayout>;
}
