import AdminPageLayout from './shared/AdminPageLayout';
import { useEffect, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import {
  Alert, Box, Button, Checkbox, Chip, CircularProgress, DialogActions, DialogContent, DialogTitle,
  IconButton, InputAdornment, List, ListItemButton, ListItemText, MenuItem, Paper,
  Stack, Switch, Tab, Tooltip, Typography,
} from '@mui/material';
import { AddOutlined, EditOutlined, MoreVertOutlined, PlayArrowOutlined, SearchOutlined } from '@mui/icons-material';
import { Dialog, Menu, TextField } from './app/ModeVisibility';
import type { Employee } from './employee-data';
import type { Group } from './data';
import type { SyncState } from './sso-sync-model';
import SsoSyncSection from './SsoSyncSection';
import { ssoInsetDivider } from './SsoVisuals';
import { domainError, providerErrors, type MeetingPolicy, type SsoDomain, type SsoProvider, type SsoState } from './sso-model';

const employeeDescription = 'Для мероприятий выбранных сотрудников будет обязателен вход через SSO';
const dialogPaper = { m: { xs: 2, sm: '40px' }, width: 760, maxWidth: 'calc(100% - 32px)', maxHeight: 'calc(100dvh - 80px)' };
const footer = { p: 2.5, borderTop: 1, borderColor: 'divider', flexShrink: 0 };
type Modal = null | 'domain' | 'provider' | 'employees' | { deleteDomain: SsoDomain };

function Section({ id, title, description, action, children }: { id: string; title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  return <Paper component="section" variant="outlined" aria-labelledby={id} sx={{ overflow: 'hidden' }}>
    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} gap={1} sx={{ p: 2.5 }}>
      <Box><Typography id={id} variant="h6" component="h2">{title}</Typography>
        {description && <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>{description}</Typography>}</Box>{action}
    </Stack>{children}
  </Paper>;
}

function ValueRow({ label, value, sensitive = false }: { label: string; value: string; sensitive?: boolean }) {
  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'minmax(180px, 1fr) minmax(0, 1.4fr)' }, gap: .75, px: 2.5, py: 1.25, ...ssoInsetDivider }}>
    <Typography variant="body2" color="text.secondary">{label}</Typography>
    <Tooltip title={sensitive ? '' : value}><Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>{value || 'Не указан'}</Typography></Tooltip>
  </Box>;
}

export default function SsoSection({ state, setState, employees, notify, syncState, setSyncState, groups }: {
  syncState: SyncState; setSyncState: Dispatch<SetStateAction<SyncState>>; groups: Group[];
  state: SsoState; setState: Dispatch<SetStateAction<SsoState>>; employees: Employee[]; notify: (message: string) => void;
}) {
  const [modal, setModal] = useState<Modal>(null);
  const [domain, setDomain] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [menu, setMenu] = useState<{ anchor: HTMLElement; id: string } | null>(null);
  const [draftProvider, setDraftProvider] = useState(state.provider);
  const [secret, setSecret] = useState('');
  const [query, setQuery] = useState('');
  const [draftIds, setDraftIds] = useState<string[]>([]);
  const [verification, setVerification] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  // A local mock check never sends credentials or requests to an identity provider.
  useEffect(() => {
    if (verification !== 'loading') return;
    const timer = window.setTimeout(() => setVerification(Object.values(providerErrors(state.provider)).some(Boolean) ? 'error' : 'success'), 900);
    return () => window.clearTimeout(timer);
  }, [verification, state.provider]);
  const directory = useMemo(() => [...new Map(employees.map(employee => [employee.id, employee])).values()], [employees]);
  const availableIds = new Set(directory.map(employee => employee.id));
  const selectedCount = state.employeeIds.filter(id => availableIds.has(id)).length;
  const filtered = directory.filter(employee => `${employee.name} ${employee.email}`.toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru')));
  const currentDomain = state.domains.find(item => item.id === menu?.id);
  const validation = providerErrors(draftProvider, secret);
  const close = () => { setModal(null); setSecret(''); setSubmitted(false); };
  function open(next: Exclude<Modal, null>) {
    setMenu(null); setSubmitted(false); setSecret(''); setModal(next);
    if (next === 'domain') setDomain('');
    if (next === 'provider') setDraftProvider({ ...state.provider });
    if (next === 'employees') { setDraftIds(state.employeeIds.filter(id => availableIds.has(id))); setQuery(''); }
  }
  function setProviderField(key: keyof Pick<SsoProvider, 'clientId' | 'scopes' | 'certificate'>, value: string) {
    setDraftProvider(previous => ({ ...previous, [key]: value }));
  }
  const policyDescriptions = {
    none: 'Требование входа через SSO для мероприятий не применяется.',
    all: 'Для мероприятий всех сотрудников будет обязателен вход через SSO.',
    selected: employeeDescription,
  };

  return <AdminPageLayout title="Настройки SSO"
    tabs={{
      value: state.tab, onChange: (_, tab: SsoState['tab']) => { setMenu(null); setState(previous => ({ ...previous, tab })); }, 'aria-label': 'Настройки SSO',
      children: [
        <Tab key="sso-tab-identification" id="sso-tab-identification" aria-controls="sso-panel-identification" value="identification" label="Идентификация" />,
        <Tab key="sso-tab-synchronization" id="sso-tab-synchronization" aria-controls="sso-panel-synchronization" value="synchronization" label="Синхронизация сотрудников" />,
      ],
    }}>
    <Box role="tabpanel" id="sso-panel-identification" aria-labelledby="sso-tab-identification" hidden={state.tab !== 'identification'}>
      <Stack gap={2.5} sx={{ maxWidth: 1040 }}>
        <Section id="sso-provider-heading" title="Протокол и настройки провайдера идентификации"
          description="Выберите протокол и настройте провайдер. Вы можете настроить только один протокол.">
          <ValueRow label="Протокол" value={state.provider.protocol} />
          <ValueRow label="SSO провайдер" value={state.provider.provider} />
          <ValueRow label="Идентификатор (Client ID)" value={state.provider.clientId} />
          <ValueRow label="Ключ (Client secret)" value={state.provider.secretConfigured ? '••••••••••••' : 'Не указан'} sensitive />
          <ValueRow label="Области (Scopes)" value={state.provider.scopes} />
          <ValueRow label="Сертификат" value={state.provider.certificate} />
          <Stack direction={{ xs: 'column', sm: 'row' }} gap={1} sx={{ px: 2.5, py: 2, ...ssoInsetDivider }}>
            <Button startIcon={verification === 'loading' ? <CircularProgress size={16} color="inherit" /> : <PlayArrowOutlined />}
              disabled={verification === 'loading'} onClick={() => setVerification('loading')}>{verification === 'loading' ? 'Проверка…' : 'Проверить работу'}</Button>
            <Button startIcon={<EditOutlined />} disabled={verification === 'loading'} onClick={() => open('provider')}>Изменить данные</Button>
          </Stack>
          {verification !== 'idle' && <Alert severity={verification === 'error' ? 'error' : verification === 'success' ? 'success' : 'info'} role="status" sx={{ mx: 2.5, mb: 2 }}>
            {verification === 'loading' ? 'Выполняется демонстрационная проверка конфигурации…' : verification === 'success'
              ? 'Демонстрационная проверка завершена. Конфигурация заполнена; подключение к реальному провайдеру не выполнялось.'
              : 'Демонстрационная проверка не пройдена. Проверьте заполнение конфигурации.'}
          </Alert>}
        </Section>
        <Section id="sso-domains-heading" title="Домены" description="Пользователи указанных доменов электронной почты будут направлены на страницу вашего провайдера идентификации."
          action={<Button startIcon={<AddOutlined />} onClick={() => open('domain')} sx={{ flexShrink: 0, alignSelf: { xs: 'flex-start', sm: 'center' } }}>Добавить домен</Button>}>
          {!state.domains.length && <Typography color="text.secondary" variant="body2" sx={{ px: 2.5, pb: 2.5 }}>Домены не добавлены</Typography>}
          {state.domains.map((item, index) => <Stack key={item.id} direction="row" alignItems="center" gap={1} sx={{ px: 2.5, py: 1.25, ...(index > 0 ? ssoInsetDivider : {}), flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
            <Tooltip title={item.name}><Typography variant="body2" noWrap sx={{ flex: '1 1 160px', minWidth: 0 }}>{item.name}</Typography></Tooltip>
            <Chip label={item.verified ? 'Подтверждён' : 'Не подтверждён'} color={item.verified ? 'success' : 'warning'} size="small" variant="outlined" />
            <IconButton size="small" aria-label={`Действия: ${item.name}`} aria-haspopup="menu" aria-expanded={menu?.id === item.id}
              aria-controls={menu?.id === item.id ? 'sso-domain-menu' : undefined} onClick={event => setMenu({ anchor: event.currentTarget, id: item.id })}><MoreVertOutlined fontSize="small" /></IconButton>
          </Stack>)}
        </Section>
        <Section id="sso-settings-heading" title="Настройки">
          <Stack gap={1} sx={{ pb: .5 }}>
            {([
              ['allowSignIn', 'Разрешить сотрудникам входить в личный кабинет через SSO', 'При первом входе сотрудник автоматически зарегистрируется, присоединится к организации и получит доступ к её тарифу'],
              ['ssoOnlyRegistration', 'Регистрировать пользователей из подтверждённых доменов только через SSO', 'Пользователи с адресами в подтверждённых доменах организации не смогут зарегистрироваться другим способом'],
            ] as const).map(([key, label, description]) => <Stack key={key} direction="row" gap={2} justifyContent="space-between" alignItems="flex-start" sx={{ px: 2.5, py: 2 }}>
              <Box sx={{ minWidth: 0, flex: 1 }}><Typography component="label" htmlFor={`sso-${key}`} variant="body2" sx={{ fontWeight: 500 }}>{label}</Typography>
                <Typography id={`sso-${key}-description`} variant="body2" color="text.secondary" sx={{ mt: .5 }}>{description}</Typography></Box>
              <Switch id={`sso-${key}`} sx={{ flexShrink: 0, mt: -1, mr: -1 }} checked={state[key]} slotProps={{ input: { 'aria-label': label, 'aria-describedby': `sso-${key}-description` } }}
                onChange={(_, checked) => { setState(previous => ({ ...previous, [key]: checked })); notify('Настройка SSO сохранена в прототипе'); }} />
            </Stack>)}
            <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'flex-start' }} gap={2} sx={{ px: 2.5, py: 2 }}>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography id="sso-meeting-policy-label" variant="body2" sx={{ fontWeight: 500 }}>К чьим мероприятиям применять требование</Typography>
                <Typography id="sso-meeting-policy-description" variant="body2" color="text.secondary" sx={{ mt: .5 }}>{policyDescriptions[state.meetingPolicy]}</Typography>
              </Box>
              <TextField select variant="standard" value={state.meetingPolicy}
                slotProps={{ input: { disableUnderline: true }, select: { displayEmpty: true, labelId: 'sso-meeting-policy-label', SelectDisplayProps: { 'aria-describedby': 'sso-meeting-policy-description' } } }}
                onChange={event => setState(previous => ({ ...previous, meetingPolicy: event.target.value as MeetingPolicy }))}
                sx={{ width: 232, maxWidth: '100%', flexShrink: 0, mt: { sm: -.5 }, alignSelf: { xs: 'flex-end', sm: 'flex-start' }, '& .MuiInputBase-root': { bgcolor: 'transparent' }, '& .MuiSelect-select': { py: .5, pl: 0, pr: 3.5, textAlign: 'right' } }}>
                <MenuItem value="none">Не применять</MenuItem><MenuItem value="all">Для всех</MenuItem><MenuItem value="selected">Выбранные сотрудники</MenuItem>
              </TextField>
            </Stack>
            {state.meetingPolicy === 'selected' && <Stack direction={{ xs: 'column', sm: 'row' }} gap={1} justifyContent="space-between" alignItems={{ sm: 'center' }} sx={{ px: 2.5, py: 2 }}>
              <Box><Typography variant="subtitle1">Выбранные сотрудники</Typography>
                <Typography variant="body2" sx={{ mt: .5 }}>{selectedCount ? `Выбрано сотрудников: ${selectedCount}` : 'Сотрудники не выбраны'}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>{employeeDescription}</Typography>
                {!selectedCount && <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>Пока сотрудники не выбраны, требование не применяется ни к чьим мероприятиям.</Typography>}</Box>
              <Button onClick={() => open('employees')} sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}>Изменить</Button>
            </Stack>}
          </Stack>
        </Section>
      </Stack>
    </Box>
    <Box role="tabpanel" id="sso-panel-synchronization" aria-labelledby="sso-tab-synchronization" hidden={state.tab !== 'synchronization'}>
      <SsoSyncSection state={syncState} setState={setSyncState} employees={employees} groups={groups} notify={notify} active={state.tab === 'synchronization'} />
    </Box>

    <Menu open={!!currentDomain} anchorEl={menu?.anchor} onClose={() => setMenu(null)} slotProps={{ list: { id: 'sso-domain-menu', 'aria-label': 'Действия с доменом' } }}>
      <MenuItem onClick={() => {
        if (!currentDomain) return;
        setState(previous => ({ ...previous, domains: previous.domains.map(item => item.id === currentDomain.id ? { ...item, verified: !item.verified } : item) }));
        notify(currentDomain.verified ? 'Подтверждение домена отозвано' : 'Домен подтверждён'); setMenu(null);
      }}>{currentDomain?.verified ? 'Отозвать подтверждение' : 'Подтвердить'}</MenuItem>
      <MenuItem sx={{ color: 'error.main' }} onClick={() => { if (currentDomain) open({ deleteDomain: currentDomain }); }}>Удалить из списка</MenuItem>
    </Menu>

    <Dialog open={modal === 'domain'} onClose={close} maxWidth="sm" fullWidth aria-labelledby="sso-domain-title" slotProps={{ paper: { sx: dialogPaper } }}>
      <Box component="form" noValidate onSubmit={event => {
        event.preventDefault(); setSubmitted(true); if (domainError(domain, state.domains)) return;
        setState(previous => ({ ...previous, domains: [...previous.domains, { id: `sso-${crypto.randomUUID()}`, name: domain.trim().toLowerCase(), verified: false }] }));
        close(); notify('Домен добавлен без подтверждения');
      }}>
        <DialogTitle id="sso-domain-title">Домен электронной почты для провайдера авторизации</DialogTitle>
        <DialogContent><TextField autoFocus fullWidth required label="Домен" value={domain} onChange={event => setDomain(event.target.value)}
          error={submitted && !!domainError(domain, state.domains)} helperText={submitted && domainError(domain, state.domains) || 'Например, company.example. Пробелы по краям будут удалены.'} sx={{ mt: 1 }} /></DialogContent>
        <DialogActions sx={footer}><Button onClick={close}>Отмена</Button><Button type="submit" variant="contained">Добавить</Button></DialogActions>
      </Box>
    </Dialog>
    <Dialog open={typeof modal === 'object' && modal !== null} onClose={close} maxWidth="xs" fullWidth aria-labelledby="sso-delete-title">
      <DialogTitle id="sso-delete-title">Удалить домен из списка?</DialogTitle>
      <DialogContent><Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>Домен «{typeof modal === 'object' && modal?.deleteDomain.name}» будет удалён из настроек SSO.</Typography></DialogContent>
      <DialogActions sx={footer}><Button onClick={close}>Отмена</Button><Button color="error" variant="contained" onClick={() => {
        if (modal && typeof modal === 'object') setState(previous => ({ ...previous, domains: previous.domains.filter(item => item.id !== modal.deleteDomain.id) }));
        close(); notify('Домен удалён из списка');
      }}>Удалить</Button></DialogActions>
    </Dialog>
    <Dialog open={modal === 'provider'} onClose={close} maxWidth={false} aria-labelledby="sso-provider-title" slotProps={{ paper: { sx: dialogPaper } }}>
      <Box component="form" noValidate sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }} onSubmit={event => {
        event.preventDefault(); setSubmitted(true); if (Object.values(validation).some(Boolean)) return;
        setState(previous => ({ ...previous, provider: { ...draftProvider, clientId: draftProvider.clientId.trim(), scopes: draftProvider.scopes.trim(),
          certificate: draftProvider.certificate.trim(), secretConfigured: draftProvider.secretConfigured || !!secret.trim() } }));
        setVerification('idle'); close(); notify('Данные провайдера сохранены в прототипе');
      }}>
        <DialogTitle id="sso-provider-title" sx={{ flexShrink: 0 }}>Изменить данные провайдера</DialogTitle>
        <DialogContent dividers><Stack gap={2}>
          <Stack direction={{ xs: 'column', sm: 'row' }} gap={2}>
            <TextField select fullWidth label="Протокол" value={draftProvider.protocol} helperText="Доступен в демонстрации"><MenuItem value="OAuth">OAuth</MenuItem></TextField>
            <TextField select fullWidth label="SSO провайдер" value={draftProvider.provider}><MenuItem value="Google Workspace">Google Workspace</MenuItem></TextField>
          </Stack>
          <TextField fullWidth required label="Идентификатор (Client ID)" value={draftProvider.clientId} onChange={event => setProviderField('clientId', event.target.value)} error={submitted && !!validation.clientId} helperText={submitted && validation.clientId} />
          <TextField fullWidth type="password" label="Ключ (Client secret)" value={secret} onChange={event => setSecret(event.target.value)} autoComplete="new-password"
            error={submitted && !!validation.secret} helperText={submitted && validation.secret || (draftProvider.secretConfigured ? 'Ключ задан. Оставьте поле пустым, чтобы сохранить текущий.' : 'Введите демонстрационный ключ')} />
          <TextField fullWidth required label="Области (Scopes)" value={draftProvider.scopes} onChange={event => setProviderField('scopes', event.target.value)} error={submitted && !!validation.scopes} helperText={submitted && validation.scopes || 'Области доступа через пробел'} />
          <TextField fullWidth multiline minRows={3} maxRows={5} label="Сертификат" value={draftProvider.certificate} onChange={event => setProviderField('certificate', event.target.value)}
            error={submitted && !!validation.certificate} helperText={submitted && validation.certificate || 'Необязательное демонстрационное значение. Подлинность сертификата не проверяется.'} />
        </Stack></DialogContent>
        <DialogActions sx={footer}><Button onClick={close}>Отмена</Button><Button variant="contained" type="submit">Сохранить</Button></DialogActions>
      </Box>
    </Dialog>
    <Dialog open={modal === 'employees'} onClose={close} maxWidth={false} aria-labelledby="sso-employees-title" aria-describedby="sso-employees-description"
      slotProps={{ paper: { sx: { ...dialogPaper, height: 680 } } }}>
      <DialogTitle id="sso-employees-title" sx={{ flexShrink: 0 }}>Выбор сотрудников</DialogTitle>
      <Box sx={{ px: 3, pb: 2, flexShrink: 0 }}>
        <Typography id="sso-employees-description" variant="body2" color="text.secondary" sx={{ mb: 2 }}>{employeeDescription}</Typography>
        <TextField autoFocus fullWidth label="Поиск сотрудников" placeholder="Имя или электронная почта" value={query} onChange={event => setQuery(event.target.value)}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchOutlined fontSize="small" /></InputAdornment> } }} />
        <Typography variant="caption" color="text.secondary" component="p" sx={{ mb: 0 }}>Выбрано: {draftIds.length} · Найдено: {filtered.length}</Typography>
      </Box>
      <DialogContent dividers sx={{ p: 0, minHeight: 0, overscrollBehavior: 'contain' }}>
        <List aria-label="Сотрудники для требования SSO" disablePadding>{filtered.map(employee => {
          const checked = draftIds.includes(employee.id);
          return <ListItemButton key={employee.id} role="checkbox" aria-checked={checked} aria-label={`${employee.name}, ${employee.email}`} onClick={() => setDraftIds(previous => checked ? previous.filter(id => id !== employee.id) : [...previous, employee.id])} sx={{ gap: 1, px: 2.5 }}>
            <Checkbox checked={checked} tabIndex={-1} disableRipple slotProps={{ input: { 'aria-hidden': true } }} sx={{ pointerEvents: 'none' }} />
            <ListItemText primary={employee.name} secondary={employee.email} slotProps={{ primary: { variant: 'body2' }, secondary: { sx: { overflowWrap: 'anywhere' } } }} />
          </ListItemButton>;
        })}</List>
        {!filtered.length && <Typography color="text.secondary" variant="body2" sx={{ p: 3 }}>{directory.length ? 'Сотрудники не найдены. Измените поисковый запрос.' : 'В организации пока нет сотрудников.'}</Typography>}
      </DialogContent>
      <DialogActions sx={footer}><Button onClick={close}>Отмена</Button><Button variant="contained" onClick={() => {
        setState(previous => ({ ...previous, employeeIds: draftIds.filter(id => availableIds.has(id)) })); close(); notify('Выбор сотрудников сохранён в прототипе');
      }}>Применить</Button></DialogActions>
    </Dialog>
  </AdminPageLayout>;
}
