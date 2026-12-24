import { useContext, useEffect, useState } from 'react';
import { Alert, Box, Button, Chip, Divider, IconButton, MenuItem, Paper, Stack, Tab, Tabs, Typography } from '@mui/material';
import { ContentCopyOutlined, MoreHorizOutlined } from '@mui/icons-material';
import { EntityDetailsDrawer } from '../../admin-ui/overlays';
import { Menu, ModeVisibility, TextField } from '../../app/ModeVisibility';
import { invitationStatus, type InvitationCollection, type InvitationFormValues, type InvitationStatus, type OrganizationInvitationLink } from '../../organization-invitations';

const labels: Record<InvitationStatus, string> = { active: 'Активна', expired: 'Истёк срок', exhausted: 'Лимит исчерпан', revoked: 'Отозвана' };
const dateFormatter = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' });
const expires = (link: OrganizationInvitationLink) => link.expiresAt ? `До ${dateFormatter.format(new Date(link.expiresAt))}` : 'Без срока действия';
const defaults: InvitationFormValues = { name: '', days: 7, maxUses: null };

type Props = { collection: InvitationCollection; onCreate: (values: InvitationFormValues) => boolean; onRename: (id: string, name: string) => boolean; onRevoke: (id: string) => boolean; onCopy: (link: OrganizationInvitationLink) => void; onDirty?: (dirty: boolean) => void; now?: number };
function LinkStatus({ link, now }: { link: OrganizationInvitationLink; now: number }) {
  const status = invitationStatus(link, now);
  return <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center"><Chip size="small" label={labels[status]} color={status === 'active' ? 'success' : 'default'} variant="outlined" /><Typography variant="body2" color="text.secondary">{expires(link)}</Typography></Stack>;
}

export function InvitationLinkForm({ values, onChange, rename }: { values: InvitationFormValues; onChange: (values: InvitationFormValues) => void; rename?: boolean }) {
  return <Stack gap={2}>
    <TextField autoFocus required fullWidth label="Название ссылки" placeholder="Для новых сотрудников" value={values.name} onChange={event => onChange({ ...values, name: event.target.value })} />
    {!rename && <><TextField select label="Срок действия" value={values.days ?? 'none'} onChange={event => onChange({ ...values, days: event.target.value === 'none' ? null : Number(event.target.value) })}>
      <MenuItem value={1}>1 день</MenuItem><MenuItem value={7}>7 дней</MenuItem><MenuItem value={30}>30 дней</MenuItem><MenuItem value="none">Без срока действия</MenuItem>
    </TextField><TextField select label="Максимальное количество вступлений" value={values.maxUses ?? 'none'} onChange={event => onChange({ ...values, maxUses: event.target.value === 'none' ? null : Number(event.target.value) })}>
      {[1, 10, 50].map(limit => <MenuItem key={limit} value={limit}>{limit}</MenuItem>)}<MenuItem value="none">Без ограничений</MenuItem>
    </TextField></>}
  </Stack>;
}

export function InvitationLinksWidget({ collection, onCreate, onRename, onRevoke, onCopy, onDirty, now: fixedNow }: Props) {
  const visible = useContext(ModeVisibility);
  const [clock, setClock] = useState(Date.now);
  useEffect(() => { if (fixedNow !== undefined) return; const timer = window.setInterval(() => setClock(Date.now()), 1000); return () => window.clearInterval(timer); }, [fixedNow]);
  const now = fixedNow ?? clock;
  const active = collection.links.filter(link => invitationStatus(link, now) === 'active');
  const history = collection.links.filter(link => invitationStatus(link, now) !== 'active');
  const primary = active.find(link => link.id === collection.primaryId);
  const [view, setView] = useState<'list' | 'create' | 'rename' | 'details' | 'revoke' | null>(null);
  const [tab, setTab] = useState<'active' | 'history'>('active');
  const [selectedId, setSelectedId] = useState('');
  const [form, setForm] = useState(defaults);
  const [error, setError] = useState('');
  const [discard, setDiscard] = useState(false);
  const [menu, setMenu] = useState<{ anchor: HTMLElement; link: OrganizationInvitationLink } | null>(null);
  const selected = collection.links.find(link => link.id === selectedId);
  const editing = view === 'create' || view === 'rename';
  const formDirty = view === 'create' ? JSON.stringify(form) !== JSON.stringify(defaults) : view === 'rename' && form.name !== selected?.name;
  useEffect(() => { onDirty?.(formDirty); }, [formDirty, onDirty]);
  function go(next: typeof view) { setView(next); setDiscard(false); setError(''); setMenu(null); }
  function close() { if (editing && formDirty) setDiscard(true); else go(null); }
  function create() { setForm(defaults); go('create'); }
  function select(link: OrganizationInvitationLink, next: 'details' | 'rename' | 'revoke') {
    setSelectedId(link.id); setForm({ ...defaults, name: link.name }); go(next);
  }
  function submit() {
    if (!form.name.trim()) return;
    const saved = view === 'create' ? onCreate(form) : selected && onRename(selected.id, form.name.trim());
    if (saved) { if (view === 'create') setTab('active'); go('list'); } else setError('Не удалось сохранить изменения. Повторите попытку.');
  }
  function item(link: OrganizationInvitationLink) {
    const usable = invitationStatus(link, now) === 'active';
    return <Paper variant="outlined" key={link.id} sx={{ p: 2 }}><Stack gap={1}>
      <Typography component="div" variant="subtitle1" sx={{ overflowWrap: 'anywhere' }}>{link.name}</Typography><LinkStatus link={link} now={now} />
      {link.createdAt && <Typography variant="body2" color="text.secondary">Создана {dateFormatter.format(new Date(link.createdAt))}</Typography>}
      {link.createdBy && <Typography variant="body2" color="text.secondary">Автор: {link.createdBy}</Typography>}
      {(link.maxUses !== null || link.usedCount > 0) && <Typography variant="body2" color="text.secondary">Вступления: {link.usedCount}{link.maxUses !== null && ` из ${link.maxUses}`}</Typography>}
      <Stack direction="row" gap={.5} flexWrap="wrap"><Button disabled={!usable} onClick={() => onCopy(link)} startIcon={<ContentCopyOutlined fontSize="small" />}>Копировать</Button>
        <IconButton aria-label={`Действия: ${link.name}`} onClick={event => setMenu({ anchor: event.currentTarget, link })}><MoreHorizOutlined /></IconButton></Stack>
    </Stack></Paper>;
  }
  const list = tab === 'active' ? active : history;
  return <Paper component="section" variant="outlined" sx={{ p: { xs: 2, sm: 3 }, minWidth: 0 }}>
    <Stack gap={1.5}>
      <Stack direction="row" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap={1}>
        <Typography component="h2" variant="h6">Ссылки-приглашения</Typography>
        <Typography variant="body2" color="text.secondary">Активные ссылки: <Box component="span" sx={{ fontWeight: 500, color: 'text.primary' }}>{active.length}</Box></Typography>
      </Stack>
      <Typography variant="body2" color="text.secondary">Приглашайте сотрудников в организацию и управляйте доступом по ссылкам.</Typography>
      <Divider />
      {primary ? <Stack direction="row" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap={1}>
        <Stack gap={.5} sx={{ minWidth: 0 }}><Typography component="div" variant="subtitle1" sx={{ overflowWrap: 'anywhere' }}>{primary.name}</Typography><LinkStatus link={primary} now={now} /></Stack>
        <Button startIcon={<ContentCopyOutlined fontSize="small" />} onClick={() => onCopy(primary)}>Копировать</Button>
      </Stack> : <Typography color="text.secondary" variant="body2">Нет активной основной ссылки.</Typography>}
      <Typography variant="caption" color="text.secondary">Демонстрационные ссылки</Typography>
      <Stack direction="row" gap={1} flexWrap="wrap" justifyContent="space-between"><Button variant="outlined" onClick={() => go('list')}>Управлять ссылками</Button><Button variant="contained" onClick={create}>Создать ссылку</Button></Stack>
    </Stack>
    <Menu open={!!menu && visible} anchorEl={menu?.anchor} onClose={() => setMenu(null)}>
      {menu && <MenuItem onClick={() => select(menu.link, 'details')}>Подробнее</MenuItem>}
      {menu && <MenuItem onClick={() => select(menu.link, 'rename')}>Переименовать</MenuItem>}
      {menu && invitationStatus(menu.link, now) === 'active' && <MenuItem onClick={() => select(menu.link, 'revoke')} sx={{ color: 'error.main' }}>Отозвать</MenuItem>}
    </Menu>
    <EntityDetailsDrawer open={visible && view !== null} sx={{ zIndex: theme => theme.zIndex.modal }} title="Управление ссылками" onClose={close} error={error}
      summary={<Stack gap={1}><Typography color="text.secondary">Активные ссылки: {active.length}</Typography><Typography variant="caption" color="text.secondary">Демонстрационные ссылки. Вступление по ссылке недоступно.</Typography>
        {view === 'list' && <Box><Button variant="contained" onClick={create}>Создать ссылку</Button></Box>}
        {discard && <Alert severity="warning" action={<Button color="inherit" onClick={() => go('list')}>Отменить изменения</Button>}>Черновик не сохранён.</Alert>}
      </Stack>}
      sections={view === 'list' ? [{ id: 'list', title: 'Ссылки', content: <Stack gap={2}>
        <Tabs value={tab} onChange={(_, value) => setTab(value)} aria-label="Состояние ссылок"><Tab value="active" label="Активные" /><Tab value="history" label="История" /></Tabs>
        <Stack gap={1.5}>{list.length ? list.map(item) : <Typography color="text.secondary">{tab === 'active' ? 'Нет активных ссылок' : 'История пока пуста'}</Typography>}</Stack></Stack> }]
        : editing ? [{ id: 'form', title: view === 'create' ? 'Создать ссылку' : 'Переименовать ссылку', content: <InvitationLinkForm values={form} onChange={setForm} rename={view === 'rename'} /> }]
        : selected ? [{ id: 'details', title: view === 'revoke' ? 'Отозвать ссылку?' : 'Сведения о ссылке', content: view === 'revoke' ? <Typography>Ссылка «{selected.name}» перестанет быть активной в прототипе.</Typography> : <Stack gap={1}>{item(selected)}<Typography variant="body2">{selected.maxUses === null ? 'Количество вступлений: без ограничений' : `Лимит вступлений: ${selected.maxUses}`}</Typography></Stack> }] : []}
      actions={view !== 'list' && <><Button onClick={() => go('list')}>Отмена</Button>{editing && <Button variant="contained" disabled={!form.name.trim() || (view === 'rename' && !formDirty)} onClick={submit}>{view === 'create' ? 'Создать ссылку' : 'Сохранить'}</Button>}{view === 'revoke' && selected && <Button variant="contained" color="error" onClick={() => { if (onRevoke(selected.id)) go('list'); else setError('Не удалось отозвать ссылку.'); }}>Отозвать ссылку</Button>}</>}
    />
  </Paper>;
}
