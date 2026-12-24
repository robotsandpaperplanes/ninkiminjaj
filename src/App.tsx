import AdminPageLayout, { adminPageFrame } from './shared/AdminPageLayout';
import { createMonitoringStore, MonitoringContext } from './on-prem/lab/MonitoringState';
import Overview from './on-prem/lab/Overview';
import OverviewPanel, { overviewPanelWidth } from './on-prem/lab/OverviewPanel';
import { createLabSession, LabSessionContext, OverviewOperationContext, type OperationRequest } from './on-prem/lab/session';
import { useOverviewPreference } from './on-prem/lab/useOverviewPreference';
import type { OverviewOperation } from './on-prem/lab/overview-model';
import RoleAuditPage from './cloud/RoleAuditPage';
import { commitRoleUpdate, groupAuditEvents, isStoredRoleEvent, recordPermissionOverride, sampleRoleEvents, type RoleUpdate, type RoleWorkingCopy } from './cloud/role-audit';
import EmployeeProfilePage, { MissingEmployee } from './cloud/EmployeeProfilePage';
import { readEmployeeOverrides, resolveEmployeeAccess, type OverrideKey, type OverrideValue } from './cloud/employee-access';
import { FormDialog, writeWorkingCopy } from './shared/admin-ui';
import MonitoringPage from './cloud/monitoring/MonitoringPage';
import RemainingCloudPages from './cloud/RemainingCloudPages';
import ProductsOverview from './cloud/ProductsOverview';
import ChatsModerationPage from './cloud/ChatsModerationPage';
import TeamsPage from './cloud/TeamsPage';
import CloudSidebar from './cloud/CloudSidebar';
import { cloudNavigationLabels } from './cloud/navigation';
import { designSystemEnabled } from './design-system/environment';
import { ProductInstallation, ProductInstallationVariant } from './on-prem/ProductInstallation';
import { ModeVisibility } from './app/ModeVisibility';
import OnPremAdmin from './on-prem/OnPremAdmin';
import OnPremSidebar from './on-prem/OnPremSidebar';
import { AddAccountDialog } from './on-prem/Accounts';
import { accountsAvailable } from './on-prem/accounts-model';
import HeaderLeft from './app/HeaderLeft';
import GlobalSearch from './app/search/GlobalSearch';
import { useFeatureState } from './cloud/feature-state';
import { devicesSeed, isDevices } from './cloud/remaining-model';
import type { DemoScenario } from './on-prem/AdministrationShared';
import { standardSidebarWidth, wideCloudSidebarWidth, wideSidebarQuery, wideSidebarWidth } from './app/sidebar-ui';
import { useAdminRoute } from './app/useAdminRoute';
import { remainingCloudLabels, type RemainingCloudSection, rememberedRoute, switchModeRoute, routePath, storedValue, onPremLabels, type AdminRoute, type CloudSection, type GroupDefaultsTab } from './app/routes';
import EmployeesSection from './EmployeesSection';
import { EmployeeLifecyclePolicyContext } from './app/EmployeeLifecyclePolicy';
import { EMPLOYEE_LIFECYCLE_STORAGE, createEmployeeLifecyclePolicy, loadEmployeeLifecyclePolicy } from './employee-lifecycle-model';
import SsoSection from './SsoSection';
import { advanceSync, createSyncState, loadSyncState, SYNC_STORAGE } from './sso-sync-model';
import { SSO_STORAGE, createSsoState, loadSsoState } from './sso-model';
import OrganizationSection from './OrganizationSection';
import SecuritySection, { SECURITY_STORAGE, loadSecurityState } from './SecuritySection';
import FederationsSection from './FederationsSection';
import { OrganizationIdentity } from './app/OrganizationIdentity';
import { ORGANIZATION_STORAGE, createOrganizationState, loadOrganizationState } from './organization-model';
import { ORGANIZATION_INVITATIONS_STORAGE, initialInvitationCollection } from './organization-invitations';
import { ORGANIZATION_LOGOS_STORAGE } from './organization-logos';
import { EMPLOYEE_STORAGE, createEmployeeDatabase, loadEmployeeDatabase, employeeSeed, removeEmployees } from './employee-data';
import SectionScenariosMenu from './SectionScenariosMenu';
import ApiSection from './ApiSection';
import { API_STORAGE, initialApiState, loadApiState } from './api-model';
import { makeRoleDemo, roleExample, exampleRole, type RoleDemo } from './role-scenarios';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, AppBar, Avatar, Box, Button, ButtonBase, Chip, CssBaseline, Dialog,
  DialogActions, DialogContent, DialogTitle, Divider, Drawer, IconButton, InputAdornment,
  ListItemIcon, ListItemText, Menu, MenuItem, Paper, Snackbar,
  Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  TextField, ThemeProvider, Toolbar, Tooltip, Typography, useMediaQuery,
} from '@mui/material';
import {
  AddOutlined, AdminPanelSettingsOutlined, ArrowForwardOutlined,
  CheckOutlined, ChevronRightOutlined, CloseOutlined,
  DarkModeOutlined, FlagOutlined, GroupsOutlined, LightModeOutlined, MenuOutlined,
  PersonOutlineOutlined, ReplayOutlined, SearchOutlined,
  ShieldOutlined, StarRounded, SpaceDashboardOutlined,
} from '@mui/icons-material';
import { initialGroups, type Group } from './data';
import { makeTheme } from './theme';
import GroupPage from './GroupPage';
import MultiGroupPage from './MultiGroupPage';
import { ensureSystemGroups, systemGroups } from './multi-model';
import { roleConfig } from './role-model';
import { hydrateGroup, newToken } from './group-model';

// Keep the direct Vite flag here so production builds omit the lazy page chunk.
const DesignSystemPage = import.meta.env && import.meta.env.DEV ? lazy(() => import('./design-system/pages/DesignSystemPage')) : null;
const designSystemIcon = new URL('./icons/palette_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', import.meta.url).href;

const DATA_KEY = 'mts-link-groups-prototype-v1';
const MULTI_KEY = 'mts-link-groups-prototype-v2';
const ROLE_KEY = 'mts-link-roles-prototype-v1';
const VERSION_KEY = 'mts-link-groups-active-version';
const organizationScenarios = [
  { id: 'as-is', label: 'Текущий вариант (As Is)', helper: 'Текущие права и настройки организации' },
  { id: 'to-be', label: 'Целевой вариант (To Be)', helper: 'Права и настройки по умолчанию через группы' },
];
function roleSeed(source: Group[]): Group[] {
  return structuredClone(source).filter(g => !g.systemGroup).map(g => ({ ...g, manager: '', description: undefined }));
}
const THEME_KEY = 'mts-link-groups-theme-ash-v1';
function isStoredGroups(value: unknown): value is Group[] {
  return Array.isArray(value) && value.every(g => g && typeof g.id === 'string' && typeof g.name === 'string' && typeof g.manager === 'string' && Number.isInteger(g.count) && g.count >= 0 && (!g.kind || ['admin', 'system'].includes(g.kind)));
}
function storedGroups(key = DATA_KEY, fallback = initialGroups): Group[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || 'null');
    if (isStoredGroups(value)) return value.map(hydrateGroup);
  } catch { /* A restricted browser still supports in-memory interaction. */ }
  return structuredClone(fallback).map(hydrateGroup);
}
function loadRoles(): RoleWorkingCopy {
  try {
    const value = JSON.parse(localStorage.getItem(ROLE_KEY) || 'null');
    if (isStoredGroups(value)) return { roles: value.map(hydrateGroup), events: [] };
    if (value?.version === 2 && isStoredGroups(value.roles)) {
      const events = Array.isArray(value.events) ? value.events.filter(isStoredRoleEvent) : [];
      return { roles: value.roles.map(hydrateGroup), events, permissionOverrides: readEmployeeOverrides(value.permissionOverrides) };
    }
  } catch { /* The prototype can use its in-memory working copy. */ }
  return { roles: roleSeed(storedGroups(MULTI_KEY, roleSeed(storedGroups()))), events: [] };
}
function storedDark(): boolean {
  try { return localStorage.getItem(THEME_KEY) !== 'light'; } catch { return true; }
}
function Badge({ kind }: { kind?: Group['kind'] }) {
  if (!kind) return null;
  return <Chip size="small" variant="outlined" icon={kind === 'admin' ? <StarRounded /> : undefined}
    label={kind === 'admin' ? 'Админ организации' : 'Системная'}
    sx={{ color: 'text.secondary', borderColor: 'divider', '& .MuiChip-icon': { fontSize: 15, color: 'text.secondary' } }} />;
}
function DialogHeading({ title, subtitle, onClose }: { title: string; subtitle?: string; onClose: () => void }) {
  return <DialogTitle sx={{ p: 3, pr: 7 }}>
    {subtitle && <Typography variant="caption" color="text.secondary" component="div" sx={{ mb: .75 }}>{subtitle}</Typography>}
    <Typography component="span" variant="h6">{title}</Typography>
    <IconButton aria-label="Закрыть" onClick={onClose} sx={{ position: 'absolute', right: 16, top: 18 }}><CloseOutlined fontSize="small" /></IconButton>
  </DialogTitle>;
}

function cloudWorkspace(section: CloudSection): Exclude<CloudSection, 'multi-groups' | 'roles'> {
  return section === 'roles' || section === 'multi-groups' ? 'groups' : section;
}

export default function App() {
  const { route, navigate } = useAdminRoute(next => {
    // Mode changes retain mounted drafts. Leaving a Cloud detail still uses its existing guard.
    if (next.page || next.mode !== 'cloud' || (!selectedGroup && !organizationMode) || routePath(next) === lastCloudPath.current) return true;
    const currentSection = version === 3 ? 'roles' : version === 2 ? 'multi-groups' : 'groups';
    if (selectedGroup && next.section === currentSection && next.id === selectedId) return true;
    let allowed = !leaveRef.current;
    leaveRef.current?.(() => { allowed = true; });
    if (!allowed && route.page) setNotice('Вернитесь к администрированию и сохраните или отмените изменения перед переходом.');
    return allowed;
  });
  const onPrem = route.mode !== 'cloud';
  const lab = route.mode === 'on-prem-lab';
  const [labSession] = useState(createLabSession);
  const [monitoringStore] = useState(createMonitoringStore);
  const [operationRequest, setOperationRequest] = useState<OperationRequest | null>(null);
  const designSystem = designSystemEnabled && route.page === 'design-system';
  const internalPage = designSystem;
  const globalSearchMode = route.mode === 'on-prem' || internalPage ? undefined : route.mode;
  const [initialCloud] = useState(() => route.mode === 'cloud' ? route : rememberedRoute('cloud') as Extract<AdminRoute, { mode: 'cloud' }>);
  const lastCloudPath = useRef(routePath(initialCloud));
  const [dark, setDark] = useState(storedDark);
  const theme = useMemo(() => makeTheme(dark), [dark]);
  const mobile = useMediaQuery(theme.breakpoints.down('md'));
  const wideOverview = useMediaQuery('(min-width:1600px)', { noSsr: true });
  const wideNav = useMediaQuery(wideSidebarQuery, { noSsr: true });
  const overviewPreference = useOverviewPreference(wideOverview);
  const overviewRoute = lab && route.section === 'overview';
  const fullOverview = overviewRoute && !internalPage;
  const overviewOpen = lab && !internalPage && !fullOverview && overviewPreference.open;
  const sidebarWidth = !wideNav || route.mode === 'on-prem' ? standardSidebarWidth : lab ? wideSidebarWidth : wideCloudSidebarWidth;
  const labNavigate = (section: import('./app/routes').OnPremSection) => {
    setOperationRequest(null); setMobileNav(false); navigate({ mode: 'on-prem-lab', section });
  };
  const openOverviewOperation = (operation: OverviewOperation) => {
    setOperationRequest({ section: operation.section, id: operation.id, token: Date.now(), consume: () => setOperationRequest(null) });
    navigate({ mode: 'on-prem-lab', section: operation.section, ...(operation.section === 'network' ? { tab: 'history' as const } : {}) });
  };
  const openServiceAction = (id: string, action: import('./on-prem/solution-model').Action) => {
    setOperationRequest({ section: 'solution', id: '', token: Date.now(), serviceAction: { id, action }, consume: () => setOperationRequest(null) });
    navigate({ mode: 'on-prem-lab', section: 'solution' });
  };
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const [version, setVersion] = useState<1 | 2 | 3>(() => initialCloud.section === 'roles' ? 3 : initialCloud.section === 'multi-groups' ? 2 : initialCloud.section === 'groups' ? 1 : storedValue(VERSION_KEY) === '3' ? 3 : storedValue(VERSION_KEY) === '2' ? 2 : 1);
  const [activeSection, setActiveSection] = useState(() => cloudWorkspace(initialCloud.section));
  const federationsMode = activeSection === 'federations';
  const organizationMode = activeSection === 'organization';
  const organizationToBe = version === 2;
  const remainingMode = Object.hasOwn(remainingCloudLabels, activeSection);
  const productsMode = activeSection === 'products';
  const chatsModerationMode = activeSection === 'chats-moderation';
  const teamsMode = activeSection === 'teams';
  const securityMode = activeSection === 'security';
  const ssoMode = activeSection === 'sso';
  const monitoringMode = activeSection === 'monitoring';
  const auditMode = activeSection === 'audit';
  const [sso, setSso] = useState(loadSsoState);
  const [ssoSync, setSsoSync] = useState(loadSyncState);
  useEffect(() => {
    try { localStorage.setItem(SYNC_STORAGE, JSON.stringify(ssoSync)); } catch { /* Retain in-memory operations. */ }
  }, [ssoSync]);
  const [ssoRevision, setSsoRevision] = useState(0);
  useEffect(() => {
    try { localStorage.setItem(SSO_STORAGE, JSON.stringify(sso)); } catch { /* Retain the in-memory working copy. */ }
  }, [sso]);
  const [security] = useState(loadSecurityState);
  useEffect(() => {
    try { localStorage.setItem(SECURITY_STORAGE, JSON.stringify(security)); } catch { /* Retain the in-memory working copy. */ }
  }, [security]);
  const groupMode = activeSection === 'groups';
  const [organization, setOrganization] = useState(loadOrganizationState);
  const [organizationRevision, setOrganizationRevision] = useState(0);
  useEffect(() => {
    try { localStorage.setItem(ORGANIZATION_STORAGE, JSON.stringify(organization)); } catch { /* Retain the in-memory working copy. */ }
  }, [organization]);
  const apiMode = activeSection === 'api';
  const employeeMode = activeSection === 'employees';
  const [visitedEmployees, setVisitedEmployees] = useState(employeeMode);
  useEffect(() => { if (employeeMode) setVisitedEmployees(true); }, [employeeMode]);
  const [employeeDatabase, setEmployeeDatabase] = useState(loadEmployeeDatabase);
  useEffect(() => { try { localStorage.setItem(EMPLOYEE_STORAGE, JSON.stringify(employeeDatabase)); } catch {} }, [employeeDatabase]);
  const [employeeLifecyclePolicy, setEmployeeLifecyclePolicy] = useState(loadEmployeeLifecyclePolicy);
  useEffect(() => { try { localStorage.setItem(EMPLOYEE_LIFECYCLE_STORAGE, JSON.stringify(employeeLifecyclePolicy)); } catch {} }, [employeeLifecyclePolicy]);
  const [apiState, setApiState] = useState(loadApiState);
  const roleMode = groupMode && version === 3;
  const advancedMode = version !== 1;
  const DetailPage = version === 2 ? MultiGroupPage : GroupPage;
  const [accessState, setAccessState] = useState(() => ({
    roleWorkingCopy: loadRoles(),
    originalGroups: storedGroups(),
    multiGroups: ensureSystemGroups(storedGroups(MULTI_KEY, roleSeed(storedGroups()))),
  }));
  const { roleWorkingCopy, originalGroups, multiGroups } = accessState;
  const { roles, events: roleEvents } = roleWorkingCopy;
  const [sampleEvents] = useState(() => sampleRoleEvents(employeeSeed));
  // Operations belong to Cloud state, independently of the current section or comparison version.
  useEffect(() => {
    if (!ssoSync.operations.some(operation => operation.status === 'running')) return;
    const tick = () => {
      const next = advanceSync(ssoSync, multiGroups, employeeDatabase.employees);
      if (next.state !== ssoSync) setSsoSync(next.state);
      if (next.groups !== multiGroups) setAccessState(previous => ({ ...previous, multiGroups: next.groups }));
    };
    tick();
    const timer = window.setInterval(tick, 200);
    return () => window.clearInterval(timer);
  }, [ssoSync, multiGroups, employeeDatabase.employees]);
  const [roleDemo, setRoleDemo] = useState<(RoleDemo & Pick<RoleWorkingCopy, 'events'>) | null>(null);
  const [scenarioRevision, setScenarioRevision] = useState(0);
  const canViewAudit = !roleDemo?.auditUnavailable;
  const canEditEmployeeAccess = !roleDemo?.readOnly;
  function auditContext() {
    return { id: newToken(), at: new Date().toISOString(), organization: organization.overview.name, employees: employeeDatabase.employees, source: 'interaction' as const };
  }
  function commitRoles(update: RoleUpdate) {
    const operation = auditContext();
    if (roleDemo) {
      setRoleDemo(previous => previous ? { ...previous, ...commitRoleUpdate(previous, update, { ...operation, source: 'scenario' }) } : previous);
    } else {
      setAccessState(previous => ({ ...previous, roleWorkingCopy: commitRoleUpdate(previous.roleWorkingCopy, update, operation) }));
    }
  }
  const groups = roleMode ? roleDemo?.roles ?? roles : version === 2 ? multiGroups : originalGroups;
  function commitGroups(update: RoleUpdate, audit = true) {
    const key = version === 2 ? 'multiGroups' : 'originalGroups';
    const context = audit ? auditContext() : null;
    setAccessState(previous => {
      const before = previous[key];
      const after = typeof update === 'function' ? update(before) : update;
      if (before === after) return previous;
      const events = context ? groupAuditEvents(before, after, context, version === 2 ? 'multi' : 'legacy') : [];
      const copy = previous.roleWorkingCopy;
      return { ...previous, [key]: after, roleWorkingCopy: events.length ? { ...copy, events: [...events, ...copy.events] } : copy };
    });
  }
  const setGroups = roleMode ? commitRoles : commitGroups;
  const [mobileNav, setMobileNav] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(initialCloud.id ?? null);
  const [auditActorId, setAuditActorId] = useState(initialCloud.actorId);
  const profileEmployee = employeeMode && selectedId ? employeeDatabase.employees.find(employee => employee.id === selectedId) : undefined;
  const profileMeetingSso = !!profileEmployee && (sso.meetingPolicy === 'all'
    || sso.meetingPolicy === 'selected' && sso.employeeIds.includes(profileEmployee.id));
  const auditEvents = useMemo(() => [...(roleDemo?.events ?? []), ...roleEvents, ...sampleEvents], [roleDemo?.events, roleEvents, sampleEvents]);
  const [groupDefaultsTab, setGroupDefaultsTab] = useState(initialCloud.groupTab);
  const savedRoleInScenario = roleMode && roleDemo && !groups.some(group => group.id === selectedId)
    ? roles.find(role => role.id === selectedId) : undefined;
  const selectedGroup = groupMode ? groups.find(g => g.id === selectedId) ?? savedRoleInScenario : undefined;
  const leaveRef = useRef<((after?: () => void) => void) | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [edit, setEdit] = useState<Group | 'new' | null>(null);
  const [name, setName] = useState('');
  const [manager, setManager] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [defaultsOpen, setDefaultsOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const devices = useFeatureState('devices', devicesSeed, isDevices, setNotice);
  const [standardAccountScenario, setStandardAccountScenario] = useState<DemoScenario>('success');
  const [labAccountScenario, setLabAccountScenario] = useState<DemoScenario>('success');
  const [addPersonPath, setAddPersonPath] = useState<string | null>(null);
  const currentPath = routePath(route);
  const addAccountAvailable = accountsAvailable(lab ? labAccountScenario : standardAccountScenario);
  const addPersonOpen = addPersonPath === currentPath;
  const openAddPerson = () => setAddPersonPath(currentPath);
  const closeAddPerson = () => setAddPersonPath(null);
  useEffect(() => { setAddPersonPath(null); }, [currentPath]);
  const closeResource = () => navigate({ ...route, resourceId: undefined }, true);
  const [profileAnchor, setProfileAnchor] = useState<HTMLElement | null>(null);
  useEffect(() => { setProfileAnchor(null); }, [onPrem]);
  useEffect(() => { try { localStorage.setItem(API_STORAGE, JSON.stringify(apiState)); } catch {} }, [apiState]);
  useEffect(() => { try { localStorage.setItem('mts-link-admin-active-section', activeSection); } catch {} }, [activeSection]);

  useEffect(() => { try { localStorage.setItem(DATA_KEY, JSON.stringify(originalGroups)); } catch { /* Keep changes in memory. */ } }, [originalGroups]);
  useEffect(() => { try { localStorage.setItem(MULTI_KEY, JSON.stringify(multiGroups)); } catch {} }, [multiGroups]);
  useEffect(() => { writeWorkingCopy(ROLE_KEY, { version: 2, ...roleWorkingCopy }); }, [roleWorkingCopy]);
  useEffect(() => { try { localStorage.setItem(VERSION_KEY, String(version)); } catch {} }, [version]);
  useEffect(() => { try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch { /* Theme remains usable. */ } }, [dark]);
  useEffect(() => {
    if (route.page || route.mode !== 'cloud' || routePath(route) === lastCloudPath.current) return;
    lastCloudPath.current = routePath(route);
    setActiveSection(cloudWorkspace(route.section));
    if (['groups', 'multi-groups', 'roles'].includes(route.section)) setVersion(route.section === 'roles' ? 3 : route.section === 'multi-groups' ? 2 : 1);
    setSelectedId(route.id ?? null);
    setAuditActorId(route.actorId);
    setGroupDefaultsTab(route.groupTab);
    setQuery(''); setSearchOpen(false); setMobileNav(false);
  }, [route]);
  const cloudSection: CloudSection = groupMode ? version === 3 ? 'roles' : version === 2 ? 'multi-groups' : 'groups' : activeSection;
  const cloudList = () => {
    const next: AdminRoute = { mode: 'cloud', section: cloudSection };
    if (routePath(next) === routePath(route)) {
      const close = () => { setSelectedId(null); window.scrollTo(0, 0); };
      if (selectedGroup && leaveRef.current) leaveRef.current(close); else close();
    } else navigate(next);
  };
  const groupNotices = <>
    {!onPrem && route.mode === 'cloud' && route.id && !monitoringMode && !employeeMode && !selectedGroup && !roleDemo && <Alert severity="warning" sx={{ mb: 3 }} action={<Button color="inherit" onClick={cloudList}>К списку</Button>}>Запись не найдена. Возможно, она была удалена или демоданные были сброшены.</Alert>}
    {roleMode && roleDemo && <Alert severity="info" sx={{ mb: 3 }} action={<Button size="small" color="inherit" onClick={() => selectRoleScenario('restore')}>Вернуть исходный пример</Button>}>Сценарий: {roleDemo.label}. Изменения остаются в демонстрационном примере.</Alert>}
    {roleMode && roleDemo?.readOnly && <Alert severity="info" sx={{ mb: 3 }}>Вы можете просматривать роли. Для изменений нужно разрешение «Управление ролями и назначениями».</Alert>}
  </>;
  const filtered = (version === 2 ? ensureSystemGroups(groups) : groups).filter(g => (g.name + ' ' + (advancedMode ? '' : g.manager)).toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru')));
  const duplicate = groups.some(g => g.id !== (edit && edit !== 'new' ? edit.id : '') && g.name.trim().toLocaleLowerCase('ru') === name.trim().toLocaleLowerCase('ru'));
  const nameError = !name.trim() ? (roleMode ? 'Введите название роли' : 'Введите название группы') : duplicate ? (roleMode ? 'Роль с таким названием уже существует' : 'Группа с таким названием уже существует') : '';
  const dirty = edit !== null && (name !== (edit === 'new' ? '' : edit.name) || manager !== (edit === 'new' ? '' : edit.manager));

  function openGroup(group: Group | 'new') {
    if (group !== 'new') { navigate({ mode: 'cloud', section: cloudSection, id: group.id }); return; }
    setEdit('new'); setName(''); setManager(''); setSubmitted(false);
  }
  function closeGroup() { if (dirty) setDiscardOpen(true); else setEdit(null); }
  function saveGroup() {
    setSubmitted(true);
    if (nameError || !edit) return;
    if (edit === 'new') {
      const created = roleMode ? exampleRole(newToken(), name.trim()) : hydrateGroup({ id: newToken(), name: name.trim(), manager: '', count: 0 });
      setGroups(previous => [...previous, created]);
      navigate({ mode: 'cloud', section: cloudSection, id: created.id });
      setNotice((roleMode ? 'Роль «' : 'Группа «') + name.trim() + '» создана');
    } else {
      setGroups(previous => previous.map(g => g.id === edit.id ? { ...g, name: name.trim(), manager } : g));
      setNotice('Изменения сохранены');
    }
    setEdit(null);
  }
  function selectRoleScenario(id: string) {
    const navigate = () => {
      const demo = id === 'restore' ? null : makeRoleDemo(id);
      setRoleDemo(demo ? { ...demo, events: [] } : null); setScenarioRevision(n => n + 1);
      setSelectedId(demo?.card ? roleExample(demo.card).id : null);
      setQuery(id === 'no-results' ? 'Несуществующая роль' : '');
      setSearchOpen(id === 'no-results'); setEdit(null); window.scrollTo(0, 0);
    };
    if (selectedGroup) leaveRef.current?.(navigate); else navigate();
  }
  function openGroupDefaults(groupTab: GroupDefaultsTab) {
    const group = multiGroups.find(group => group.systemGroup === 'everyone');
    if (group) navigate({ mode: 'cloud', section: 'multi-groups', id: group.id, groupTab });
  }
  function openSection(next: CloudSection) { navigate({ mode: 'cloud', section: next }); }
  function clearEmployeeOverrides(ids?: readonly string[]) {
    setAccessState(previous => {
      const copy = previous.roleWorkingCopy;
      if (!Object.keys(copy.permissionOverrides ?? {}).length) return previous;
      const remaining = ids ? Object.fromEntries(Object.entries(copy.permissionOverrides ?? {}).filter(([id]) => !ids.includes(id))) : {};
      return { ...previous, roleWorkingCopy: { ...copy, permissionOverrides: remaining } };
    });
  }
  function updateProfileOverride(key: OverrideKey, value: OverrideValue) {
    if (!profileEmployee || !canEditEmployeeAccess) return false;
    const employee = profileEmployee;
    const context = auditContext();
    const current = (copy: RoleWorkingCopy, savedGroups: Group[]) => resolveEmployeeAccess({
      employee, roles: copy.roles, groups: savedGroups, organization, defaults: employeeDatabase.settings,
      overrides: Object.hasOwn(copy.permissionOverrides ?? {}, employee.id) ? copy.permissionOverrides?.[employee.id] : undefined,
    }).rights.find(right => right.overrideKey === key);
    const right = current(roleWorkingCopy, multiGroups);
    if (!right || (value !== 'inherit' && right.restriction)) return false;
    setAccessState(previous => {
      const permission = current(previous.roleWorkingCopy, previous.multiGroups);
      if (!permission || (value !== 'inherit' && permission.restriction)) return previous;
      const next = recordPermissionOverride(previous.roleWorkingCopy, context, employee, key, permission.label, value);
      return next === previous.roleWorkingCopy ? previous : { ...previous, roleWorkingCopy: next };
    });
    setNotice(value === 'inherit' ? 'Переопределение сброшено' : 'Индивидуальное разрешение сохранено');
    return true;
  }
  const activeMenu = designSystem ? 'Design System' : onPrem ? onPremLabels[route.section] : cloudNavigationLabels[cloudSection];
  const showCloudReset = !internalPage && !onPrem && !productsMode && !chatsModerationMode && !teamsMode && !federationsMode && !securityMode && !remainingMode && !monitoringMode && !auditMode;
  useEffect(() => { document.title = activeMenu + ' · МТС Линк Бизнес'; }, [activeMenu]);
  function sectionNotice(section: string) { setNotice('Раздел «' + section + '» пока не представлен.'); }


  const sidebar = onPrem ? <OnPremSidebar key={route.mode} lab={lab} organizationName={organization.overview.name} activeSection={route.section}
    addAccount={{ onClick: openAddPerson, disabled: !addAccountAvailable }}
    onNavigate={section => { setMobileNav(false); setOperationRequest(null); navigate({ mode: lab ? 'on-prem-lab' : 'on-prem', section, ...(section === 'network' ? { tab: 'ip' as const } : {}) }); }} />
    : <CloudSidebar organizationName={organization.overview.name} activeSection={internalPage ? undefined : cloudSection}
      onAddEmployee={openAddPerson}
      onNavigate={section => { setMobileNav(false); openSection(section); }}
      onNotice={label => { setMobileNav(false); sectionNotice(label); }} />;

  return <MonitoringContext.Provider value={monitoringStore}><ProductInstallation lab={lab} labSession={labSession}><ThemeProvider theme={theme}><OrganizationIdentity.Provider value={organization.overview.name}><CssBaseline />
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', color: 'text.primary' }}>
      <AppBar position="fixed" color="inherit" elevation={0} sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider', zIndex: theme.zIndex.drawer + 1 }}>
        <Toolbar sx={{ minHeight: '64px !important', px: { xs: 1, sm: 2, md: 3 }, gap: { xs: 0, sm: 2 },
          ...(globalSearchMode && { '@media (min-width: 600px) and (max-width: 767.98px)': { gap: 1 } }) }}>
          {mobile && <IconButton edge="start" aria-label="Открыть меню" onClick={() => setMobileNav(true)}><MenuOutlined /></IconButton>}
          <HeaderLeft dark={dark} mode={route.mode} onNotice={setNotice}
            onModeChange={mode => {
              if (mode !== route.mode) {
                setMobileNav(false);
                navigate(switchModeRoute(route, mode));
              }
            }} />
          {globalSearchMode &&
            <GlobalSearch key={globalSearchMode} mode={globalSearchMode} accountScenario={labAccountScenario}
              cloud={{ employees: employeeDatabase.employees, groups: originalGroups, multiGroups, roles: roleDemo?.roles ?? roles, devices: devices.state, canViewAudit }}
              onNavigate={next => { setMobileNav(false); setOperationRequest(null); navigate(next); }} />}
          <Tooltip title={dark ? 'Включить светлую тему' : 'Включить тёмную тему'}><IconButton aria-label={dark ? 'Включить светлую тему' : 'Включить тёмную тему'} onClick={() => setDark(value => !value)}>{dark ? <LightModeOutlined sx={{ fontSize: 22 }} /> : <DarkModeOutlined sx={{ fontSize: 22 }} />}</IconButton></Tooltip>
          {!internalPage && !onPrem && groupMode && <Tooltip title={roleMode ? 'Поиск ролей' : 'Поиск групп'}><IconButton aria-label={roleMode ? 'Поиск ролей' : 'Поиск групп'} color={searchOpen ? 'primary' : 'default'} onClick={() => { if (selectedGroup) { leaveRef.current?.(); return; } setSearchOpen(v => !v); setQuery(''); }}><SearchOutlined sx={{ fontSize: 22 }} /></IconButton></Tooltip>}
          <Tooltip title="Уведомления"><IconButton aria-label="Уведомления" sx={{ display: { xs: 'none', sm: 'inline-flex' } }} onClick={() => setNotice('Новых уведомлений нет')}><FlagOutlined sx={{ fontSize: 21 }} /></IconButton></Tooltip>
          {lab && !internalPage && <Tooltip title="Обзор системы"><span><IconButton aria-label="Обзор системы" aria-expanded={overviewOpen} aria-controls="lab-overview-panel" disabled={fullOverview} color={overviewOpen ? 'primary' : 'default'} onClick={() => overviewPreference.setOpen(!overviewOpen)}><SpaceDashboardOutlined sx={{ fontSize: 22 }} /></IconButton></span></Tooltip>}
          <Box component="span" id="on-prem-scenarios" sx={{ display: onPrem && !internalPage ? 'inline-flex' : 'none' }} />
          {fullOverview && <SectionScenariosMenu section="Обзор системы" entries={[
            { id: 'monitor-normal', label: 'Ресурсы LAB · обычная нагрузка' },
            { id: 'monitor-hotspot', label: 'Ресурсы LAB · локальная перегрузка' },
            { id: 'monitor-incomplete', label: 'Ресурсы LAB · неполные данные' },
            { id: 'monitor-capacity-limit', label: 'Ёмкость LAB · лимит достигнут' },
            { id: 'solution', label: 'Сценарии управления решением', helper: 'Изменить конфигурацию и проверить операции в существующем разделе' },
            { id: 'servers', label: 'Сценарии серверов и сети' },
            { id: 'license', label: 'Сценарии лицензии' },
            { id: 'certificates', label: 'Сценарии сертификатов' },
          ]} onSelect={section => section.startsWith('monitor-') ? monitoringStore.setScenario(section.slice(8) as import('./on-prem/lab/resource-model').MonitoringScenario) : labNavigate(section as import('./app/routes').OnPremSection)} />}
          {!internalPage && !onPrem && <SectionScenariosMenu key={activeMenu} section={activeMenu} roles={roleMode} card={!!selectedGroup}
            entries={organizationMode ? organizationScenarios : undefined}
            active={organizationMode ? (organizationToBe ? 'to-be' : 'as-is') : roleDemo?.id}
            onSelect={id => {
              if (organizationMode && id !== (organizationToBe ? 'to-be' : 'as-is')) {
                if (leaveRef.current) leaveRef.current(); else setVersion(id === 'to-be' ? 2 : 1);
              }
              if (roleMode) selectRoleScenario(id);
            }} />}
          <Tooltip title="Профиль и оформление"><IconButton aria-label="Профиль и оформление" aria-haspopup="menu" aria-expanded={Boolean(profileAnchor)} onClick={e => setProfileAnchor(e.currentTarget)} sx={{ p: .5, ml: { xs: 0, sm: .5 } }}><Avatar sx={{ width: 34, height: 34, bgcolor: 'action.selected', color: 'primary.main', border: 1, borderColor: 'divider' }}><PersonOutlineOutlined sx={{ fontSize: 21 }} /></Avatar></IconButton></Tooltip>
        </Toolbar>
      </AppBar>
      <Drawer variant={mobile ? 'temporary' : 'permanent'} open={!mobile || mobileNav} onClose={() => setMobileNav(false)}
        sx={{ width: { md: sidebarWidth }, flexShrink: 0, '& .MuiDrawer-paper': { width: sidebarWidth, boxSizing: 'border-box', top: 64, height: 'calc(100% - 64px)', bgcolor: 'background.paper', borderRight: 1, borderColor: 'divider' } }}
        ModalProps={{ keepMounted: true }}>
        {sidebar}
      </Drawer>
      <Box component="main" sx={{ ml: { md: `${sidebarWidth}px` }, mr: overviewOpen && wideOverview ? `${overviewPanelWidth}px` : 0, minWidth: 0, pt: '64px' }}>
        <Box sx={{ ...(designSystem || fullOverview || route.mode === 'on-prem'
          ? { p: { xs: 2, sm: 3, md: lab ? 3 : 5 }, maxWidth: lab ? 'none' : 1500 } : adminPageFrame), minWidth: 0, mx: 'auto' }}>
          {designSystem && DesignSystemPage && <Suspense fallback={<Typography>Загрузка дизайн-системы…</Typography>}><DesignSystemPage dark={dark} onBack={() => navigate({ ...route, page: undefined })} /></Suspense>}
          <ProductInstallationVariant lab={false}><OnPremAdmin accountScenario={{ value: standardAccountScenario, change: setStandardAccountScenario }} onAddAccount={openAddPerson}
            active={route.mode === 'on-prem' && !internalPage} section={route.mode === 'on-prem' ? route.section : 'certificates'} networkTab={route.mode === 'on-prem' && route.section === 'network' ? route.tab : undefined} onNetworkTabChange={tab => navigate({ mode: 'on-prem', section: 'network', tab })} notify={setNotice} /></ProductInstallationVariant>
          <LabSessionContext.Provider value={labSession}><ProductInstallationVariant lab><OverviewOperationContext.Provider value={operationRequest}>
            <OnPremAdmin accountScenario={{ value: labAccountScenario, change: setLabAccountScenario }} onAddAccount={openAddPerson}
              resourceId={lab ? route.resourceId : undefined} onCloseResource={closeResource} active={lab && !internalPage} section={lab ? route.section : 'certificates'} networkTab={lab && route.section === 'network' ? route.tab : undefined} onNetworkTabChange={tab => navigate({ mode: 'on-prem-lab', section: 'network', tab })} notify={setNotice} />
            {fullOverview && <Overview full serviceAction={openServiceAction} navigate={labNavigate} openOperation={openOverviewOperation} />}
          </OverviewOperationContext.Provider></ProductInstallationVariant></LabSessionContext.Provider>
          <EmployeeLifecyclePolicyContext.Provider value={{ policy: employeeLifecyclePolicy, setPolicy: setEmployeeLifecyclePolicy }}><ModeVisibility.Provider value={!onPrem && !internalPage}><Box hidden={onPrem || internalPage} sx={{ display: onPrem || internalPage ? 'none' : 'block' }}>
          <ModeVisibility.Provider value={!onPrem && !internalPage && remainingMode}><Box hidden={!remainingMode} sx={{ display: remainingMode ? 'block' : 'none' }}><RemainingCloudPages devices={devices} resourceId={route.mode === 'cloud' ? route.resourceId : undefined} onCloseResource={closeResource} section={remainingMode ? activeSection as RemainingCloudSection : 'branding'} notify={setNotice} /></Box></ModeVisibility.Provider>
          <ModeVisibility.Provider value={!onPrem && !internalPage && monitoringMode}><Box hidden={!monitoringMode} sx={{ display: monitoringMode ? 'block' : 'none', minWidth: 0 }}><MonitoringPage employees={employeeDatabase.employees} eventId={monitoringMode && route.mode === 'cloud' ? route.id : undefined} onEvent={id => navigate({ mode: 'cloud', section: 'monitoring', ...(id ? { id } : {}) })} /></Box></ModeVisibility.Provider>
          {auditMode && (canViewAudit ? <RoleAuditPage key={auditActorId ?? ''} events={auditEvents} actorId={auditActorId}
            actorName={employeeDatabase.employees.find(employee => employee.id === auditActorId)?.name} clearActor={() => openSection('audit')} />
            : <AdminPageLayout title="Журнал событий"><Alert severity="info">Журнал событий недоступен в этом сценарии.</Alert></AdminPageLayout>)}
          {(visitedEmployees || employeeMode) && <ModeVisibility.Provider value={!onPrem && !internalPage && employeeMode && !selectedId}>
            <Box hidden={!employeeMode || !!selectedId}>
              <EmployeesSection database={employeeDatabase} roles={roles} setDatabase={setEmployeeDatabase} notify={setNotice}
                onOpenProfile={id => navigate({ mode: 'cloud', section: 'employees', id })}
                sectionActive={employeeMode} onRemove={clearEmployeeOverrides} onReset={() => clearEmployeeOverrides()} />
            </Box>
          </ModeVisibility.Provider>}
          {employeeMode && selectedId && (profileEmployee ? <EmployeeProfilePage key={profileEmployee.id} employee={profileEmployee}
            database={employeeDatabase} roles={roles} groups={multiGroups} organization={organization}
            overrides={Object.hasOwn(roleWorkingCopy.permissionOverrides ?? {}, profileEmployee.id) ? roleWorkingCopy.permissionOverrides?.[profileEmployee.id] : undefined}
            events={auditEvents} canViewAudit={canViewAudit} canEditAccess={canEditEmployeeAccess} navigate={navigate}
            meetingSsoRequired={profileMeetingSso} mobileBrowser={security.mobileBrowser}
            saveIdentity={update => {
              setEmployeeDatabase(previous => ({ ...previous, employees: previous.employees.map(employee => employee.id === profileEmployee.id ? { ...employee, ...update } : employee) }));
              setNotice('Профиль сотрудника сохранён');
            }}
            saveSettings={individualSettings => {
              setEmployeeDatabase(previous => ({ ...previous, employees: previous.employees.map(employee => employee.id === profileEmployee.id ? { ...employee, individualSettings } : employee) }));
              setNotice('Индивидуальные настройки сохранены');
            }}
            setOverride={updateProfileOverride}
            remove={() => {
              if (profileEmployee.role === 'owner' || profileEmployee.status !== 'active') return;
              setEmployeeDatabase(previous => removeEmployees(previous, [profileEmployee.id]));
              clearEmployeeOverrides([profileEmployee.id]);
              navigate({ mode: 'cloud', section: 'employees' });
              setNotice('Сотрудник исключён из организации');
            }} /> : <MissingEmployee navigate={navigate} />)}
          {productsMode ? <ProductsOverview onNavigate={openSection} /> : chatsModerationMode ? <ChatsModerationPage /> : teamsMode ? <TeamsPage notify={setNotice} />
            : auditMode || monitoringMode || remainingMode || employeeMode ? null : federationsMode ? <FederationsSection /> : organizationMode ? <OrganizationSection key={organizationRevision} state={organization} setState={setOrganization}
            employees={employeeDatabase.employees} notify={setNotice} leaveRef={leaveRef} onOpenGroupDefaults={openGroupDefaults}
            toBe={organizationToBe} /> : securityMode ?
            <SecuritySection /> : ssoMode ? <SsoSection key={ssoRevision} state={sso} setState={setSso} syncState={ssoSync} setSyncState={setSsoSync} groups={multiGroups} employees={employeeDatabase.employees} notify={setNotice} /> : apiMode ? <ApiSection state={apiState} setState={setApiState} notify={setNotice} query={query} setQuery={setQuery} /> : <>
          {selectedGroup ? <DetailPage key={version + selectedGroup.id + (roleMode ? scenarioRevision : '')} readOnly={roleMode && (!!roleDemo?.readOnly || !!savedRoleInScenario)} scenario={roleMode && roleDemo?.card && selectedGroup.id === roleExample(roleDemo.card).id ? roleDemo.card : undefined} roleMode={advancedMode} group={selectedGroup} groups={savedRoleInScenario ? roles : groups} defaultTab={groupDefaultsTab}
            onSave={next => setGroups(previous => previous.map(g => g.id === next.id ? next : g))}
            onDelete={id => { setGroups(previous => previous.filter(g => g.id !== id)); setSelectedId(null); navigate({ mode: 'cloud', section: cloudSection }, false, true); }}
            onBack={cloudList} parentHref={routePath({ mode: 'cloud', section: cloudSection })}
            parentLabel={roleMode ? 'Роли' : 'Группы'} notices={groupNotices} notify={setNotice} leaveRef={leaveRef}
          /> : <AdminPageLayout title={cloudNavigationLabels[cloudSection]}
            caption={roleMode ? 'Роли определяют доступ к продуктам и разрешения пользователей. Управление — у администратора и владельца организации.' : version === 2 ? 'Сотрудник может состоять в нескольких группах. Группы определяют квоты, разрешения и настройки.' : 'Используйте группы для индивидуальных лимитов, настроек и управления пользователями'}
            actions={<Button disabled={roleMode && !!roleDemo?.readOnly} variant="contained" startIcon={<AddOutlined />} onClick={() => openGroup('new')}>{roleMode ? 'Создать роль' : 'Добавить'}</Button>}>
            {groupNotices}
          {!advancedMode && <Paper variant="outlined" sx={{ mb: 3.5, overflow: 'hidden' }}>
            <ButtonBase onClick={() => setDefaultsOpen(true)} aria-label="Проверьте права для новых сотрудников по умолчанию" sx={{ width: '100%', p: { xs: 2, sm: 2.5 }, textAlign: 'left', justifyContent: 'flex-start', gap: 2, '&:hover': { bgcolor: 'action.hover' } }}>
              <Box sx={{ flexShrink: 0, display: { xs: 'none', sm: 'flex' }, alignItems: 'center', justifyContent: 'center', width: 40, height: 44, borderRadius: '7px', bgcolor: 'action.selected', color: 'primary.main' }}><ShieldOutlined sx={{ fontSize: 23 }} /></Box>
              <Box sx={{ flex: 1 }}><Typography variant="subtitle1" sx={{ mb: .5 }}>Проверьте права для новых сотрудников по умолчанию</Typography>
                <Typography variant="body2" color="text.secondary">Они распространяются на участников, не входящих в группы @nobs и @plebs</Typography></Box>
              <ChevronRightOutlined sx={{ color: 'text.secondary', fontSize: 23, flexShrink: 0 }} />
            </ButtonBase>
          </Paper>}
          {roleMode && groups.length > 0 && groups.every(g => !!g.systemGroup) && <Alert severity="info" sx={{ mb: 3 }}>Пока нет созданных ролей. Системные роли уже доступны — создайте свою роль для нужного набора разрешений.</Alert>}
          {searchOpen && <Stack direction="row" gap={1} sx={{ mb: 2 }}>
            <TextField autoFocus fullWidth inputProps={{ 'aria-label': roleMode ? 'Поиск по ролям' : advancedMode ? 'Поиск по группам' : 'Поиск по группам и менеджерам' }} placeholder={roleMode ? 'Поиск по названию роли' : advancedMode ? 'Поиск по названию группы' : 'Поиск по названию группы или менеджеру'} value={query} onChange={e => setQuery(e.target.value)}
              InputProps={{ startAdornment: <InputAdornment position="start"><SearchOutlined fontSize="small" /></InputAdornment>, endAdornment: query ? <InputAdornment position="end"><IconButton aria-label="Очистить поиск" size="small" onClick={() => setQuery('')}><CloseOutlined fontSize="small" /></IconButton></InputAdornment> : undefined }}
              sx={{ bgcolor: 'background.paper' }} />
            <Tooltip title="Закрыть поиск"><IconButton aria-label="Закрыть поиск" onClick={() => { setSearchOpen(false); setQuery(''); }}><CloseOutlined fontSize="small" /></IconButton></Tooltip>
          </Stack>}
          <TableContainer component={Paper} variant="outlined" sx={{ overflow: 'hidden' }}>
            <Table aria-label={roleMode ? 'Созданные роли' : 'Созданные группы'} sx={{ tableLayout: 'fixed' }}>
              <TableHead sx={{ bgcolor: 'background.default' }}><TableRow>
                <TableCell sx={{ width: { xs: '67%', sm: advancedMode ? '84%' : '51%' }, px: { xs: 2, sm: 2.5 }, py: 1.5 }}>{roleMode ? 'Созданные роли' : version === 2 ? 'Группы' : 'Созданные группы'}</TableCell>
                {!phone && !advancedMode && <TableCell sx={{ width: '33%', py: 1.5 }}>Менеджер</TableCell>}
                <TableCell align="right" sx={{ width: { xs: '33%', sm: '16%' }, px: { xs: 2, sm: 2.5 }, py: 1.5 }}>Сотрудники</TableCell>
              </TableRow></TableHead>
              <TableBody>
                {filtered.map(g => <TableRow key={g.id} hover sx={{ '&:last-child td': { borderBottom: 0 }, cursor: 'pointer', ...(version === 2 && g.systemGroup ? { bgcolor: 'action.hover', ...(g.systemGroup === 'everyone' ? { '& td': { borderTop: 2, borderColor: 'divider' } } : {}), ...(g.systemGroup === 'administrator' ? { '& td': { borderBottom: 2, borderColor: 'divider' } } : {}) } : {}) }} onClick={() => openGroup(g)}>
                  <TableCell sx={{ px: { xs: 2, sm: 2.5 }, py: 2.25 }}>
                    <Stack direction="row" alignItems="center" flexWrap="wrap" useFlexGap gap={1}>
                      <Box component="button" aria-label={(roleMode ? 'Открыть роль ' : 'Открыть группу ') + g.name} onClick={e => { e.stopPropagation(); openGroup(g); }} sx={{ font: 'inherit', color: 'inherit', bgcolor: 'transparent', border: 0, p: 0, textAlign: 'left', cursor: 'pointer', overflowWrap: 'anywhere', '&:hover': { color: 'primary.main' } }}>{g.name}</Box>{(version === 2 || roleMode) && g.systemGroup ? <Chip size="small" color={systemGroups[g.systemGroup].color} label={systemGroups[g.systemGroup].caption} /> : advancedMode ? <Chip size="small" variant="outlined" label={roleConfig(g).administrative ? 'Административная' : 'Пользовательская'} sx={{ color: 'text.secondary', borderColor: 'divider' }} /> : <Badge kind={g.kind} />}
                    </Stack>
                    
                    {phone && !advancedMode && <Typography variant="caption" component="div" color="text.secondary" sx={{ mt: .75 }}>{g.manager || 'Не назначен'}</Typography>}
                  </TableCell>
                  {!phone && !advancedMode && <TableCell sx={{ color: !g.manager || g.kind === 'admin' ? 'text.secondary' : 'text.primary', py: 2.25, overflowWrap: 'anywhere' }}>{g.manager || 'Не назначен'}</TableCell>}
                  <TableCell align="right" sx={{ px: { xs: 2, sm: 2.5 }, py: 2.25, fontVariantNumeric: 'tabular-nums' }}>{(version === 2 || roleMode) && g.systemGroup ? <Typography variant="caption" color="text.secondary">Автоматически</Typography> : g.count}</TableCell>
                </TableRow>)}
                {!filtered.length && <TableRow><TableCell colSpan={phone || advancedMode ? 2 : 3} sx={{ borderBottom: 0, py: 7, textAlign: 'center' }}>
                  <SearchOutlined sx={{ color: 'text.secondary', fontSize: 28, mb: 1 }} /><Typography variant="subtitle1">{roleMode ? 'Роли не найдены' : 'Группы не найдены'}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: .5, mb: 2 }}>{advancedMode ? 'Попробуйте другое название' : 'Попробуйте другое название или имя менеджера'}</Typography><Button onClick={() => setQuery('')}>Сбросить поиск</Button>
                </TableCell></TableRow>}
              </TableBody>
            </Table>
          </TableContainer>
          </AdminPageLayout>}
          </>}
          </Box></ModeVisibility.Provider></EmployeeLifecyclePolicyContext.Provider>
        </Box>
      </Box>
    </Box>

    <LabSessionContext.Provider value={labSession}><OverviewPanel open={overviewOpen} persistent={wideOverview} onClose={() => overviewPreference.setOpen(false)} navigate={labNavigate} openOperation={openOverviewOperation} /></LabSessionContext.Provider>
    {onPrem ? <AddAccountDialog open={addPersonOpen && addAccountAvailable} onClose={closeAddPerson} />
      : <FormDialog title="Добавить сотрудника" open={addPersonOpen} onClose={closeAddPerson}>
        <Box sx={{ minHeight: 160 }} />
      </FormDialog>}
    <Dialog open={!internalPage && !onPrem && edit !== null} onClose={closeGroup} fullWidth maxWidth="sm" fullScreen={phone} aria-labelledby="group-dialog-title">
      <DialogHeading title={roleMode ? 'Создать роль' : edit === 'new' ? 'Добавить группу' : 'Настройки группы'} subtitle={roleMode ? 'Организация / Роли' : 'Организация / Группы'} onClose={closeGroup} />
      <Box component="form" onSubmit={e => { e.preventDefault(); saveGroup(); }}>
        <DialogContent dividers sx={{ p: 3 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>{roleMode ? 'Укажите название. Затем назначьте роль пользователям и настройте разрешения.' : edit === 'new' ? 'Укажите название. Затем можно добавить участников и настроить группу.' : 'Основная информация о группе и ответственном менеджере.'}</Typography>
          {edit && edit !== 'new' && edit.kind && <Box sx={{ mb: 2.5 }}><Badge kind={edit.kind} /></Box>}
          <Stack spacing={3}>
            <TextField autoFocus label={roleMode ? 'Название роли' : 'Название группы'} value={name} onChange={e => setName(e.target.value)} fullWidth required error={submitted && !!nameError} helperText={submitted && nameError ? nameError : undefined} inputProps={{ maxLength: 120 }} />

          </Stack>
          {edit && edit !== 'new' && <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 3, pt: 2.5, borderTop: 1, borderColor: 'divider' }}>
            <Stack direction="row" alignItems="center" gap={1}><GroupsOutlined sx={{ color: 'text.secondary', fontSize: 19 }} /><Typography variant="body2">{roleMode ? 'Сотрудники с ролью' : 'Сотрудники в группе'}</Typography></Stack><Typography variant="subtitle1">{edit.count}</Typography>
          </Stack>}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, gap: 1 }}><Button onClick={closeGroup} color="inherit">Отмена</Button><Button variant="contained" type="submit">{roleMode ? 'Создать роль' : edit === 'new' ? 'Создать группу' : 'Сохранить'}</Button></DialogActions>
      </Box>
    </Dialog>

    <Dialog open={!internalPage && !onPrem && discardOpen} onClose={() => setDiscardOpen(false)} maxWidth="xs" fullWidth aria-labelledby="discard-title">
      <DialogTitle id="discard-title">Отменить изменения?</DialogTitle><DialogContent><Typography variant="body2" color="text.secondary">Введённые данные не сохранятся.</Typography></DialogContent>
      <DialogActions sx={{ p: 2 }}><Button onClick={() => setDiscardOpen(false)}>Продолжить</Button><Button color="error" onClick={() => { setDiscardOpen(false); setEdit(null); }}>Отменить изменения</Button></DialogActions>
    </Dialog>
    <Dialog open={!internalPage && !onPrem && defaultsOpen} onClose={() => setDefaultsOpen(false)} maxWidth="sm" fullWidth aria-labelledby="defaults-title">
      <DialogHeading title="Права новых сотрудников" subtitle="Организация / Права по умолчанию" onClose={() => setDefaultsOpen(false)} />
      <DialogContent dividers sx={{ p: 3 }}>
        <Alert icon={<AdminPanelSettingsOutlined fontSize="small" />} severity="info" sx={{ mb: 3 }}><Typography variant="body2">Права по умолчанию распространяются на участников, не входящих в группы @nobs и @plebs.</Typography></Alert>
        <Typography variant="subtitle1" sx={{ mb: 1 }}>Группы, исключённые из этого правила</Typography>
        {['nobs', 'plebs'].map(id => groups.find(g => g.id === id)).filter((g): g is Group => Boolean(g)).map(g => <ButtonBase key={g.id} onClick={() => { setDefaultsOpen(false); openGroup(g); }} sx={{ width: '100%', justifyContent: 'space-between', textAlign: 'left', py: 1.75, borderBottom: 1, borderColor: 'divider' }}>
          <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap"><Typography variant="body2">{g.name}</Typography><Badge kind={g.kind} /><Typography variant="caption" color="text.secondary">@{g.id}</Typography></Stack><ArrowForwardOutlined sx={{ color: 'text.secondary', fontSize: 18 }} />
        </ButtonBase>)}
      </DialogContent><DialogActions sx={{ px: 3, py: 2 }}><Button variant="contained" onClick={() => setDefaultsOpen(false)}>Понятно</Button></DialogActions>
    </Dialog>
    <Menu anchorEl={profileAnchor} open={Boolean(profileAnchor)} onClose={() => setProfileAnchor(null)} anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }} transformOrigin={{ horizontal: 'right', vertical: 'top' }} slotProps={{ paper: { sx: { width: 255, mt: 1 } } }}>
      <Box sx={{ px: 2, py: 1 }}><Typography variant="subtitle1">{onPrem ? 'Администратор сервера' : 'Администратор организации'}</Typography><Typography variant="caption" color="text.secondary">{onPrem ? 'Серверное администрирование' : organization.overview.name}</Typography></Box><Divider />
      <MenuItem onClick={() => { setDark(false); setProfileAnchor(null); }}><ListItemIcon><LightModeOutlined fontSize="small" /></ListItemIcon><ListItemText>Светлая тема</ListItemText>{!dark && <CheckOutlined fontSize="small" color="primary" />}</MenuItem>
      <MenuItem onClick={() => { setDark(true); setProfileAnchor(null); }}><ListItemIcon><DarkModeOutlined fontSize="small" /></ListItemIcon><ListItemText>Тёмная тема</ListItemText>{dark && <CheckOutlined fontSize="small" color="primary" />}</MenuItem>
      {designSystemEnabled && <MenuItem onClick={() => { setProfileAnchor(null); navigate({ ...route, page: 'design-system' }); }}><ListItemIcon><Box component="span" aria-hidden="true" sx={{ width: 20, height: 20, bgcolor: 'currentColor', mask: `url("${designSystemIcon}") center / contain no-repeat` }} /></ListItemIcon><ListItemText>Дизайн-система</ListItemText></MenuItem>}
      {showCloudReset && <Divider />}
      {showCloudReset && <MenuItem onClick={() => { setProfileAnchor(null); setResetOpen(true); }}><ListItemIcon><ReplayOutlined fontSize="small" /></ListItemIcon><ListItemText primary="Сбросить изменения" secondary={activeMenu} /></MenuItem>}
    </Menu>
    <Dialog open={showCloudReset && resetOpen} onClose={() => setResetOpen(false)} maxWidth="xs" fullWidth aria-labelledby="reset-title">
      <DialogTitle id="reset-title">{ssoMode ? 'Вернуть исходные настройки SSO?' : organizationMode ? 'Вернуть исходные настройки организации?' : employeeMode ? 'Вернуть исходную базу сотрудников?' : apiMode ? 'Вернуть исходный пример API?' : roleMode ? 'Вернуть исходные роли?' : 'Вернуть исходные группы?'}</DialogTitle><DialogContent><Typography variant="body2" color="text.secondary">Изменения текущей версии будут сброшены. Данные остальных разделов сохранятся.</Typography></DialogContent><DialogActions sx={{ p: 2 }}><Button onClick={() => setResetOpen(false)}>Отмена</Button><Button color="error" onClick={() => { if (ssoMode) { setSsoSync(createSyncState()); setSso(createSsoState()); setSsoRevision(value => value + 1); setResetOpen(false); setNotice('Исходные настройки SSO восстановлены'); return; } if (organizationMode) {
        const baseline = createOrganizationState();
        if (organizationToBe) {
          if (!writeWorkingCopy(ORGANIZATION_INVITATIONS_STORAGE, initialInvitationCollection(organization.overview.invitation.token)) ||
            !writeWorkingCopy(ORGANIZATION_LOGOS_STORAGE, { primary: null })) {
            setResetOpen(false); setNotice('Не удалось сбросить настройки организации.'); return;
          }
          setOrganization(previous => ({ ...previous, overview: { ...previous.overview, name: baseline.overview.name, domainJoining: baseline.overview.domainJoining } }));
        } else setOrganization(baseline);
        setOrganizationRevision(value => value + 1);
        setResetOpen(false); setNotice('Исходные настройки организации восстановлены'); return;
      } if (employeeMode) { setEmployeeDatabase(createEmployeeDatabase()); clearEmployeeOverrides(); setEmployeeLifecyclePolicy(createEmployeeLifecyclePolicy()); setResetOpen(false); setNotice('Исходная база сотрудников восстановлена'); return; } if (apiMode) { setApiState(initialApiState()); setQuery(''); setResetOpen(false); setNotice('Исходный пример API восстановлен'); return; }
        const restored = (advancedMode ? roleSeed(initialGroups) : structuredClone(initialGroups)).map(hydrateGroup);
        if (roleMode) {
          if (roleDemo) setRoleDemo(previous => previous ? { ...previous, roles: restored } : previous);
          else setAccessState(previous => ({ ...previous, roleWorkingCopy: { ...previous.roleWorkingCopy, roles: restored } }));
        } else commitGroups(version === 2 ? ensureSystemGroups(restored) : restored, false);
        setSelectedId(null);
        navigate({ mode: 'cloud', section: cloudSection }, false, true);
        setQuery(''); setResetOpen(false);
        setNotice(roleMode ? 'Исходные роли восстановлены' : 'Исходные группы восстановлены');
      }}>Вернуть</Button></DialogActions>
    </Dialog>
    <Snackbar open={!!notice} autoHideDuration={4500} onClose={() => setNotice('')} anchorOrigin={{ horizontal: 'center', vertical: 'bottom' }} message={notice} action={<IconButton color="inherit" size="small" aria-label="Закрыть уведомление" onClick={() => setNotice('')}><CloseOutlined fontSize="small" /></IconButton>} />
  </OrganizationIdentity.Provider></ThemeProvider></ProductInstallation></MonitoringContext.Provider>;
}
