import { useState } from 'react';
import { Button, IconButton, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TableSortLabel } from '@mui/material';
import { AddOutlined, MoreVertOutlined } from '@mui/icons-material';
import { Menu, TextField } from '../app/ModeVisibility';
import { ConfirmAction, FormDialog, PageHeading } from '../shared/admin-ui';
import { devicesSeed, deviceErrors, isDevices, type Device } from './remaining-model';
import { ResetFeature, useFeatureState } from './feature-state';

export default function DevicesPage({ notify }: { notify: (message: string) => void }) {
  const { state, save, reset } = useFeatureState('devices', devicesSeed, isDevices, notify);
  const [query, setQuery] = useState('');
  const [ascending, setAscending] = useState(true);
  const [page, setPage] = useState(0);
  const [draft, setDraft] = useState<Device | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [menu, setMenu] = useState<{ anchor: HTMLElement; device: Device } | null>(null);
  const [deleting, setDeleting] = useState<Device | null>(null);
  const [discard, setDiscard] = useState(false);
  const errors = draft ? deviceErrors(draft, state) : { name: '', uri: '' };
  const filtered = state.filter(item => `${item.name} ${item.uri}`.toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru'))).sort((a, b) => a.name.localeCompare(b.name, 'ru') * (ascending ? 1 : -1));
  const currentPage = Math.min(page, Math.max(0, Math.ceil(filtered.length / 10) - 1));
  const edit = (device: Device) => { setDraft({ ...device }); setSubmitted(false); };
  const original = state.find(item => item.id === draft?.id);
  const dirty = !!draft && (original ? draft.name !== original.name || draft.uri !== original.uri : !!draft.name || !!draft.uri);
  const close = () => dirty ? setDiscard(true) : setDraft(null);
  return <><PageHeading title="Мои устройства" description="Список поддерживаемых устройств, которые работают по протоколу SIP" action={<Button variant="contained" startIcon={<AddOutlined />} onClick={() => edit({ id: `device-${Math.max(0, ...state.map(item => Number(item.id.split('-').at(-1)) || 0)) + 1}`, name: '', uri: '' })}>Добавить</Button>} /><TextField label="Поиск устройств" fullWidth value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} sx={{ mb: 3 }} /><Paper variant="outlined"><TableContainer><Table size="small" aria-label="Устройства SIP"><TableHead><TableRow><TableCell><TableSortLabel active direction={ascending ? 'asc' : 'desc'} onClick={() => setAscending(value => !value)}>Название устройства</TableSortLabel></TableCell><TableCell>Адрес SIP URI</TableCell><TableCell align="right">Действия</TableCell></TableRow></TableHead><TableBody>{filtered.slice(currentPage * 10, currentPage * 10 + 10).map(device => <TableRow key={device.id} hover><TableCell sx={{ minWidth: 200 }}>{device.name}</TableCell><TableCell sx={{ overflowWrap: 'anywhere', minWidth: 240 }}>{device.uri}</TableCell><TableCell align="right"><IconButton aria-label={`Действия: ${device.name}`} onClick={e => setMenu({ anchor: e.currentTarget, device })}><MoreVertOutlined fontSize="small" /></IconButton></TableCell></TableRow>)}{!filtered.length && <TableRow><TableCell colSpan={3}>Устройства не найдены</TableCell></TableRow>}</TableBody></Table></TableContainer><TablePagination component="div" count={filtered.length} rowsPerPage={10} rowsPerPageOptions={[10]} page={currentPage} onPageChange={(_, value) => setPage(value)} labelDisplayedRows={({ from, to, count }) => `${from}–${to} из ${count}`} getItemAriaLabel={type => type === 'next' ? 'Следующая страница' : 'Предыдущая страница'} /></Paper><ResetFeature onReset={() => { reset(); setQuery(''); setPage(0); setDraft(null); }} />
    <Menu anchorEl={menu?.anchor} open={!!menu} onClose={() => setMenu(null)}><MenuItem onClick={() => { if (menu) edit(menu.device); setMenu(null); }}>Редактировать</MenuItem><MenuItem onClick={() => { setDeleting(menu?.device ?? null); setMenu(null); }}>Удалить</MenuItem></Menu>
    <FormDialog title={original ? 'Редактировать устройство' : 'Добавить устройство'} open={!!draft && !discard} onClose={close} actions={<Button variant="contained" onClick={() => { setSubmitted(true); if (draft && !errors.name && !errors.uri) { const next = { ...draft, name: draft.name.trim(), uri: draft.uri.trim() }; save(original ? state.map(item => item.id === next.id ? next : item) : [...state, next]); setDraft(null); } }}>Сохранить</Button>}>{draft && <Stack gap={3} sx={{ py: 1 }}><TextField autoFocus label="Название устройства" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} error={submitted && !!errors.name} helperText={submitted && errors.name} /><TextField label="Адрес SIP URI" value={draft.uri} onChange={e => setDraft({ ...draft, uri: e.target.value })} error={submitted && !!errors.uri} helperText={submitted && errors.uri || 'Например: sip:room@devices.example:5060'} /></Stack>}</FormDialog>
    <ConfirmAction title="Отменить несохранённые изменения?" open={discard} onClose={() => setDiscard(false)} label="Отменить изменения" onConfirm={() => { setDiscard(false); setDraft(null); }}>Данные устройства не будут сохранены.</ConfirmAction><ConfirmAction title="Удалить устройство?" open={!!deleting} label="Удалить" onClose={() => setDeleting(null)} onConfirm={() => { save(state.filter(item => item.id !== deleting?.id), 'Устройство удалено'); setDeleting(null); }}>Устройство «{deleting?.name}» будет удалено из списка.</ConfirmAction>
  </>;
}
