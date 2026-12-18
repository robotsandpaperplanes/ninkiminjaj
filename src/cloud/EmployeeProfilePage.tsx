import { useEffect, useId, useMemo, useRef, useState, type MouseEvent } from 'react';
import { Alert, Box, Button, Chip, IconButton, Link, MenuItem, Paper, Stack, Tab, Tabs, Typography } from '@mui/material';
import { ArrowBackOutlined, EditOutlined, HistoryOutlined, MoreVertOutlined, VisibilityOutlined } from '@mui/icons-material';
import AccessPreview from '../AccessPreview';
import EmployeeProfileDialog, { EmployeeAvatar } from '../EmployeeProfileDialog';
import { employeeSettingLabels } from '../EmployeeSettingsFields';
import { previewProductNames } from '../PreviewChat';
import { Menu } from '../app/ModeVisibility';
import { routePath } from '../app/routes';
import type { Group } from '../data';
import type { Employee, EmployeeDatabase, EmployeeSettings } from '../employee-data';
import type { OrganizationState } from '../organization-model';
import { ConfirmAction, SettingsSection } from '../shared/admin-ui';
import EmployeeAccessPanel, { accessLabels, AccessStateChip, AssignmentLink, type CloudNavigate } from './EmployeeAccessPanel';
import EmployeeActivity from './EmployeeActivity';
import EmployeeProfileSettings, { preferenceLabel } from './EmployeeProfileSettings';
import { resolveEmployeeAccess, type EmployeeAccess, type EmployeePermissionOverrides, type OverrideKey, type OverrideValue } from './employee-access';
import type { CloudAuditEvent } from './role-audit';

const statuses = { active: 'Активен', invited: 'Ожидает подтверждения', requested: 'Запрос на вступление' } as const;
const rolesForAccount = { owner: 'Владелец', admin: 'Админ', employee: 'Сотрудник', guest: 'Гость' } as const;
const tabs = ['Обзор', 'Доступ и полномочия', 'Индивидуальные настройки'];
const listRoute = { mode: 'cloud', section: 'employees' } as const;

type Props = {
  employee: Employee;
  database: EmployeeDatabase;
  roles: readonly Group[];
  groups: readonly Group[];
  organization: OrganizationState;
  overrides?: EmployeePermissionOverrides;
  events: readonly CloudAuditEvent[];
  canViewAudit: boolean;
  canEditAccess: boolean;
  meetingSsoRequired: boolean;
  mobileBrowser: boolean;
  navigate: CloudNavigate;
  saveIdentity: (update: Pick<Employee, 'name' | 'email'>) => void;
  saveSettings: (settings: Partial<EmployeeSettings>) => void;
  setOverride: (key: OverrideKey, value: OverrideValue) => boolean;
  remove: () => void;
};

function IdentityValue({ label, value }: { label: string; value?: string }) {
  return value ? <Box>
    <Typography component="dt" variant="caption" color="text.secondary">{label}</Typography>
    <Typography component="dd" variant="body2" sx={{ m: 0, overflowWrap: 'anywhere' }}>{value}</Typography>
  </Box> : null;
}

function ProfileOverview({ employee, database, access, onTab, navigate }: Pick<Props, 'employee' | 'database' | 'navigate'>
  & { access: EmployeeAccess; onTab: (tab: number) => void }) {
  const overrides = access.rights.filter(permission => permission.override !== 'inherit');
  const preferences = access.preferences.filter(setting => setting.individual !== undefined);
  const allowed = access.rights.filter(permission => permission.effective === 'allow').length;
  const conflicts = access.rights.filter(permission => permission.inherited === 'conflict').length;
  const fields = database.profileFields.flatMap(field => {
    const value = employee.customFieldValues?.[field.id];
    return typeof value === 'string' && value.trim() ? [{ label: field.name, value, id: field.id }] : [];
  });
  const assignments = [...access.roles, ...access.memberships, ...(access.baseline ? [access.baseline] : [])];

  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
    <SettingsSection title="Учётная запись">
      <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))', gap: 2 }}>
        <IdentityValue label="Статус" value={statuses[employee.status]} />
        <IdentityValue label="Тип" value={employee.role === 'guest' ? 'Гость' : 'Сотрудник организации'} />
        <IdentityValue label="Тариф сотрудника" value={employee.tariff} />
        {fields.map(field => <IdentityValue key={field.id} label={field.label} value={field.value} />)}
      </Box>
    </SettingsSection>
    <SettingsSection title="Доступ и полномочия">
      {assignments.length ? <Stack direction="row" flexWrap="wrap" useFlexGap gap={1.5}>
        {assignments.map(item => <AssignmentLink key={item.type + item.group.id} assignment={item} navigate={navigate} />)}
      </Stack> : <Typography variant="body2" color="text.secondary">Дополнительные роли и группы не назначены</Typography>}
      <Typography variant="body2">Разрешено в расчёте · {allowed}{conflicts > 0 && ' · Конфликты источников · ' + conflicts}</Typography>
      <Button sx={{ alignSelf: 'flex-start' }} size="small" onClick={() => onTab(1)}>Проверить итоговые права</Button>
    </SettingsSection>
    <SettingsSection title="Индивидуальные исключения">
      {!overrides.length && !preferences.length && <Typography variant="body2" color="text.secondary">Индивидуальные значения не заданы</Typography>}
      {overrides.map(permission => <Typography key={permission.id} variant="body2">
        {permission.label} · {permission.overrideApplied ? accessLabels[permission.effective] : 'Исключение не применяется'}
      </Typography>)}
      {preferences.map(setting => <Typography key={setting.key} variant="body2">
        {employeeSettingLabels[setting.key]} · {preferenceLabel(setting.individual)}
      </Typography>)}
      <Button sx={{ alignSelf: 'flex-start' }} size="small" onClick={() => onTab(2)}>Открыть индивидуальные настройки</Button>
    </SettingsSection>
    {access.restrictions.length > 0 && <SettingsSection title="Ограничения безопасности">
      {access.restrictions.map(restriction => <Typography key={restriction} variant="body2">{restriction}</Typography>)}
    </SettingsSection>}
  </Box>;
}

function EmployeePreview({ employee, access, onClose }: { employee: Employee; access: EmployeeAccess; onClose: () => void }) {
  const allowed = access.products.filter(product => previewProductNames.includes(product.id) && product.effective === 'allow').map(product => product.id);
  const [section, setSection] = useState(allowed[0] ?? '');
  const selected = allowed.includes(section) ? section : allowed[0] ?? '';
  const rights = access.rights.filter(permission => permission.product === selected);
  return <AccessPreview open onClose={onClose} section={selected} onSection={setSection} allowedProducts={allowed}
    title={<Typography variant="h6">Просмотр от имени сотрудника</Typography>}
    subtitle={<Stack direction="row" gap={1} alignItems="center" sx={{ mt: 0.75 }}>
      <EmployeeAvatar employee={employee} size={32} />
      <Typography variant="body2">{employee.name} · {rolesForAccount[employee.role]}{access.roles.length > 0 && ' · ' + access.roles.map(item => item.group.name).join(', ')}</Typography>
    </Stack>}
    exitLabel="Завершить просмотр"
    notice="Это предварительный просмотр интерфейса с учётом прав сотрудника. Действия от его имени не выполняются. В макете доступны только представленные продукты. Доступ к данным и объектам здесь не проверяется."
    explanation={<Paper component="aside" aria-label="Почему это доступно" variant="outlined" sx={{ p: 2 }}>
      <Stack gap={1.5}>
        <Typography component="h2" variant="subtitle1">Почему это доступно</Typography>
        <Typography variant="body2" color="text.secondary">Продукты в макете</Typography>
        {access.products.filter(product => previewProductNames.includes(product.id)).map(product => (
          <Stack key={product.id} direction="row" justifyContent="space-between" alignItems="center" gap={1}>
            <Typography variant="body2">{product.id}</Typography><AccessStateChip value={product.effective} />
          </Stack>
        ))}
        {selected && <Typography variant="subtitle2">Разрешения · {selected}</Typography>}
        {rights.map(permission => <Box key={permission.id}>
          <Typography variant="body2">{permission.label} · {accessLabels[permission.effective]}</Typography>
          {permission.overrideApplied && <Typography variant="caption" color="info.main">Переопределено индивидуально</Typography>}
        </Box>)}
        {selected === 'Встречи' && <>
          <Typography variant="subtitle2">Итоговые настройки встреч</Typography>
          {access.preferences.map(item => <Typography key={item.key} variant="body2">
            {employeeSettingLabels[item.key]} · {preferenceLabel(item.effective)}
          </Typography>)}
          {access.restrictions.map(restriction => <Typography key={restriction} variant="body2">{restriction}</Typography>)}
        </>}
      </Stack>
    </Paper>} />;
}

export function MissingEmployee({ navigate }: Pick<Props, 'navigate'>) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { title.current?.focus({ preventScroll: true }); }, []);
  return <Stack gap={2} alignItems="flex-start">
    <Typography ref={title} tabIndex={-1} component="h1" variant="h4">Сотрудник не найден</Typography>
    <Alert severity="warning">Запись недоступна. Возможно, сотрудника исключили из организации.</Alert>
    <Button startIcon={<ArrowBackOutlined />} onClick={() => navigate(listRoute)}>К списку сотрудников</Button>
  </Stack>;
}

export default function EmployeeProfilePage({
  employee, database, roles, groups, organization, overrides, events, canViewAudit, canEditAccess, navigate,
  meetingSsoRequired, mobileBrowser, saveIdentity, saveSettings, setOverride, remove,
}: Props) {
  const [tab, setTab] = useState(0);
  const [overlay, setOverlay] = useState<'edit' | 'activity' | 'preview' | 'remove' | null>(null);
  const [menu, setMenu] = useState<HTMLButtonElement | null>(null);
  const ids = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const focusTab = useRef(false);
  const access = useMemo(() => resolveEmployeeAccess({
    employee, roles, groups, organization, defaults: database.settings, overrides, meetingSsoRequired, mobileBrowser,
  }), [employee, roles, groups, organization, database.settings, overrides, meetingSsoRequired, mobileBrowser]);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    if (!focusTab.current) return;
    focusTab.current = false;
    document.getElementById(ids + '-tab-' + tab)?.focus();
  }, [ids, tab]);

  const close = () => setOverlay(null);
  const openList = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(listRoute);
  };
  return <Stack gap={2.5} sx={{ minWidth: 0, pb: 3 }}>
    <Link href={routePath(listRoute)} onClick={openList} underline="hover" sx={{ alignSelf: 'flex-start', display: 'inline-flex', gap: 1, alignItems: 'center' }}>
      <ArrowBackOutlined fontSize="small" />К списку сотрудников
    </Link>
    <Paper variant="outlined" component="header" sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack gap={2}>
        <Stack direction="row" alignItems="flex-start" gap={2}>
          <EmployeeAvatar employee={employee} size={56} />
          <Box sx={{ minWidth: 0, flex: 1, overflowWrap: 'anywhere' }}>
            <Typography ref={heading} tabIndex={-1} component="h1" variant="h4" sx={{ fontSize: { xs: 24, sm: 30 }, outline: 0 }}>{employee.name}</Typography>
            <Typography color="text.secondary">{employee.email}</Typography>
            {(access.position || employee.department) && <Typography variant="body2" sx={{ mt: 0.5 }}>{[access.position, employee.department].filter(Boolean).join(' · ')}</Typography>}
          </Box>
          {employee.status === 'active' && employee.role !== 'owner' && <IconButton aria-label="Действия с сотрудником"
            aria-haspopup="menu" aria-expanded={Boolean(menu)} onClick={event => setMenu(event.currentTarget)}><MoreVertOutlined /></IconButton>}
        </Stack>
        <Stack direction="row" useFlexGap flexWrap="wrap" gap={1}>
          <Chip size="small" color={employee.status === 'active' ? 'success' : 'default'} label={statuses[employee.status]} />
          <Chip size="small" color={employee.role === 'owner' ? 'warning' : employee.role === 'admin' ? 'info' : 'default'} label={rolesForAccount[employee.role]} />
          {access.roles.length > 0 && <Chip size="small" variant="outlined" label={`Назначено ролей · ${access.roles.length}`} />}
        </Stack>
        <Stack direction="row" useFlexGap flexWrap="wrap" gap={1}>
          <Button variant="contained" startIcon={<EditOutlined />} onClick={() => setOverlay('edit')}>Редактировать</Button>
          {canViewAudit
            ? <Button variant="outlined" startIcon={<HistoryOutlined />} onClick={() => setOverlay('activity')}>Последние действия</Button>
            : <Typography variant="body2" color="text.secondary" sx={{ alignSelf: 'center' }}>Журнал событий недоступен в этом сценарии</Typography>}
          <Button variant="outlined" startIcon={<VisibilityOutlined />} onClick={() => setOverlay('preview')}>Посмотреть как сотрудник</Button>
        </Stack>
      </Stack>
    </Paper>
    <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" scrollButtons="auto" aria-label="Разделы профиля сотрудника"
      sx={{ borderBottom: 1, borderColor: 'divider' }}>
      {tabs.map((label, index) => <Tab key={label} label={label} id={ids + '-tab-' + index} aria-controls={ids + '-panel-' + index} />)}
    </Tabs>
    <Box role="tabpanel" id={ids + '-panel-0'} aria-labelledby={ids + '-tab-0'} hidden={tab !== 0} sx={{ minWidth: 0 }}>
      {tab === 0 && <ProfileOverview employee={employee} database={database} access={access} onTab={next => {
        focusTab.current = true;
        setTab(next);
      }} navigate={navigate} />}
    </Box>
    <Box role="tabpanel" id={ids + '-panel-1'} aria-labelledby={ids + '-tab-1'} hidden={tab !== 1} sx={{ minWidth: 0 }}>
      {tab === 1 && <EmployeeAccessPanel access={access} navigate={navigate} setOverride={setOverride} canEdit={canEditAccess} />}
    </Box>
    <Box role="tabpanel" id={ids + '-panel-2'} aria-labelledby={ids + '-tab-2'} hidden={tab !== 2} sx={{ minWidth: 0 }}>
      <EmployeeProfileSettings employee={employee} preferences={access.preferences} onSave={saveSettings} />
    </Box>
    <Menu anchorEl={menu} open={!!menu} onClose={() => setMenu(null)}>
      <MenuItem onClick={() => { setMenu(null); setOverlay('remove'); }} sx={{ color: 'error.main' }}>Исключить сотрудника</MenuItem>
    </Menu>
    {overlay === 'edit' && <EmployeeProfileDialog standalone={false} employee={employee} profileFields={database.profileFields} onClose={close}
      isEmailTaken={email => database.employees.some(record => record.id !== employee.id && record.email.toLowerCase() === email.toLowerCase())}
      onSave={update => { saveIdentity(update); close(); }} />}
    {overlay === 'activity' && canViewAudit && <EmployeeActivity employee={employee} events={events} open onClose={close}
      openJournal={() => navigate({ mode: 'cloud', section: 'audit', actorId: employee.id })} />}
    {overlay === 'preview' && <EmployeePreview employee={employee} access={access} onClose={close} />}
    <ConfirmAction title="Исключить сотрудника?" open={overlay === 'remove'} onClose={close}
      label="Исключить" onConfirm={remove}>{employee.name} будет исключён из списка сотрудников организации.</ConfirmAction>
  </Stack>;
}
