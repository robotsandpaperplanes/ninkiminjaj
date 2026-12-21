import AdminPageLayout from '../shared/AdminPageLayout';
import { useState } from 'react';
import { Button, IconButton, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TableSortLabel } from '@mui/material';
import { AddOutlined, MoreVertOutlined } from '@mui/icons-material';
import { Menu, TextField } from '../app/ModeVisibility';
import { ConfirmAction, FormDialog } from '../shared/admin-ui';
import { deviceErrors, type Device } from './remaining-model';
import { ResetFeature, useFeatureState } from './feature-state';

export type DevicesWorkingCopy = ReturnType<typeof useFeatureState<Device[]>>;

export default function DevicesPage({ devices: { state, save, reset }, resourceId, onCloseResource }: {
  devices: DevicesWorkingCopy; resourceId?: string; onCloseResource: () => void;
}) {
  const [query, setQuery] = useState('');
  const [ascending, setAscending] = useState(true);
  const [page, setPage] = useState(0);
  const [draft, setDraft] = useState<Device | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [menu, setMenu] = useState<{ anchor: HTMLElement; device: Device } | null>(null);
  const [deleting, setDeleting] = useState<Device | null>(null);
  const [discard, setDiscard] = useState(false);
  const [previousResourceId, setPreviousResourceId] = useState(resourceId);
  const [linkedDraft, setLinkedDraft] = useState(() => state.find(device => device.id === resourceId) ?? null);
  if (resourceId !== previousResourceId) {
    setPreviousResourceId(resourceId);
    setLinkedDraft(state.find(device => device.id === resourceId) ?? null);
    setSubmitted(false);
    setDiscard(false);
  }
  const activeDraft = linkedDraft ?? draft;
  const updateDraft = linkedDraft ? setLinkedDraft : setDraft;
  const closeEditor = () => { if (linkedDraft) onCloseResource(); else setDraft(null); };
  const errors = activeDraft ? deviceErrors(activeDraft, state) : { name: '', uri: '' };
  const filtered = state.filter(item => `${item.name} ${item.uri}`.toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru'))).sort((a, b) => a.name.localeCompare(b.name, 'ru') * (ascending ? 1 : -1));
  const currentPage = Math.min(page, Math.max(0, Math.ceil(filtered.length / 10) - 1));
  const edit = (device: Device) => { setDraft({ ...device }); setSubmitted(false); };
  const original = state.find(item => item.id === activeDraft?.id);
  const dirty = !!activeDraft && (original ? activeDraft.name !== original.name || activeDraft.uri !== original.uri : !!activeDraft.name || !!activeDraft.uri);
  const close = () => dirty ? setDiscard(true) : closeEditor();
  return <AdminPageLayout title="Мои устройства" caption="Список поддерживаемых устройств, которые работают по протоколу SIP" actions={<Button variant="contained" startIcon={<AddOutlined />} onClick={() => edit({ id: `device-${Math.max(0, ...state.map(item => Number(item.id.split('-').at(-1)) || 0)) + 1}`, name: '', uri: '' })}>Добавить</Button>}><TextField label="Поиск устройств" fullWidth value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} sx={{ mb: 3 }} /><Paper variant="outlined"><TableContainer><Table size="small" aria-label="Устройства SIP"><TableHead><TableRow><TableCell><TableSortLabel active direction={ascending ? 'asc' : 'desc'} onClick={() => setAscending(value => !value)}>Название устройства</TableSortLabel></TableCell><TableCell>Адрес SIP URI</TableCell><TableCell align="right">Действия</TableCell></TableRow></TableHead><TableBody>{filtered.slice(currentPage * 10, currentPage * 10 + 10).map(device => <TableRow key={device.id} hover><TableCell sx={{ minWidth: 200 }}>{device.name}</TableCell><TableCell sx={{ overflowWrap: 'anywhere', minWidth: 240 }}>{device.uri}</TableCell><TableCell align="right"><IconButton aria-label={`Действия: ${device.name}`} onClick={e => setMenu({ anchor: e.currentTarget, device })}><MoreVertOutlined fontSize="small" /></IconButton></TableCell></TableRow>)}{!filtered.length && <TableRow><TableCell colSpan={3}>Устройства не найдены</TableCell></TableRow>}</TableBody></Table></TableContainer><TablePagination component="div" count={filtered.length} rowsPerPage={10} rowsPerPageOptions={[10]} page={currentPage} onPageChange={(_, value) => setPage(value)} labelDisplayedRows={({ from, to, count }) => `${from}–${to} из ${count}`} getItemAriaLabel={type => type === 'next' ? 'Следующая страница' : 'Предыдущая страница'} /></Paper><ResetFeature onReset={() => { reset(); setQuery(''); setPage(0); closeEditor(); }} />
    <Menu anchorEl={menu?.anchor} open={!!menu} onClose={() => setMenu(null)}><MenuItem onClick={() => { if (menu) edit(menu.device); setMenu(null); }}>Редактировать</MenuItem><MenuItem onClick={() => { setDeleting(menu?.device ?? null); setMenu(null); }}>Удалить</MenuItem></Menu>
    <FormDialog title={original ? 'Редактировать устройство' : 'Добавить устройство'} open={!!activeDraft && !discard} onClose={close} actions={<Button variant="contained" onClick={() => { setSubmitted(true); if (activeDraft && !errors.name && !errors.uri) { const next = { ...activeDraft, name: activeDraft.name.trim(), uri: activeDraft.uri.trim() }; save(original ? state.map(item => item.id === next.id ? next : item) : [...state, next]); closeEditor(); } }}>Сохранить</Button>}>{activeDraft && <Stack gap={3} sx={{ py: 1 }}><TextField autoFocus label="Название устройства" value={activeDraft.name} onChange={e => updateDraft({ ...activeDraft, name: e.target.value })} error={submitted && !!errors.name} helperText={submitted && errors.name} /><TextField label="Адрес SIP URI" value={activeDraft.uri} onChange={e => updateDraft({ ...activeDraft, uri: e.target.value })} error={submitted && !!errors.uri} helperText={submitted && errors.uri || 'Например: sip:room@devices.example:5060'} /></Stack>}</FormDialog>
    <ConfirmAction title="Отменить несохранённые изменения?" open={discard} onClose={() => setDiscard(false)} label="Отменить изменения" onConfirm={() => { setDiscard(false); closeEditor(); }}>Данные устройства не будут сохранены.</ConfirmAction><ConfirmAction title="Удалить устройство?" open={!!deleting} label="Удалить" onClose={() => setDeleting(null)} onConfirm={() => { save(state.filter(item => item.id !== deleting?.id), 'Устройство удалено'); setDeleting(null); }}>Устройство «{deleting?.name}» будет удалено из списка.</ConfirmAction>
  </AdminPageLayout>;
}
