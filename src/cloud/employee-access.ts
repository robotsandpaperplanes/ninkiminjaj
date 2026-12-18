import type { Group } from '../data';
import type { Employee, EmployeeSettings } from '../employee-data';
import { functionalGroupRights } from '../functional-group-rights';
import { getDetails, productLabels } from '../group-model';
import { normalizeBaseline, permissionState as groupState } from '../multi-model';
import type { OrganizationState } from '../organization-model';
import { roleAdminRights, roleProducts, roleSections, rightScope } from '../role-catalog';
import { roleConfig } from '../role-model';
import { adminState, communicationState, permissionState, preferenceState, productState, recordingValue, type RoleState } from '../role-states';
import { cloudMemberId } from '../sso-sync-model';

const overrideKeys = ['createChats', 'createChannels'] as const;
export const employeeAccessExperiment = { personalPermissions: true, eligiblePermissions: overrideKeys };
export type OverrideKey = typeof overrideKeys[number];
export type OverrideValue = 'allow' | 'deny' | 'inherit';
export type EmployeePermissionOverrides = Partial<Record<OverrideKey, Exclude<OverrideValue, 'inherit'>>>;
export type EmployeeOverrides = Record<string, EmployeePermissionOverrides>;
export type EffectiveState = RoleState | 'conflict' | 'unknown';
type SourceType = 'role' | 'group' | 'baseline' | 'organization' | 'personal' | 'system' | 'product';

type Source<Value> = { type: SourceType; id?: string; name: string; value: Value; detail?: string };
type PermissionSource = Source<EffectiveState>;
type ResolvedPermission = {
  id: string;
  label: string;
  description?: string;
  category: string;
  product?: string;
  inherited: EffectiveState;
  effective: EffectiveState;
  sources: PermissionSource[];
  applied: PermissionSource[];
  override: OverrideValue;
  overrideApplied: boolean;
  overrideKey?: OverrideKey;
  restriction?: string;
};
export type EffectivePermission = ResolvedPermission;
export type PreferenceValue = EmployeeSettings[keyof EmployeeSettings] | 'organization';
export type EmployeePreference = {
  key: keyof EmployeeSettings;
  inherited?: PreferenceValue;
  individual?: PreferenceValue;
  effective?: PreferenceValue;
  sources: Source<PreferenceValue>[];
  conflict: boolean;
};

type Assignment = { group: Group; type: 'role' | 'group' | 'baseline' | 'system'; member?: ReturnType<typeof getDetails>['members'][number] };
type AccessInput = {
  employee: Employee;
  roles: readonly Group[];
  groups: readonly Group[];
  defaults: EmployeeSettings;
  organization: OrganizationState;
  overrides?: EmployeePermissionOverrides;
  meetingSsoRequired?: boolean;
  mobileBrowser?: boolean;
};

function findAssignments(groups: readonly Group[], employeeId: string, type: 'role' | 'group'): Assignment[] {
  return groups.flatMap(group => {
    if (group.systemGroup) return [];
    const member = group.details?.members.find(candidate => cloudMemberId(candidate) === employeeId);
    return member ? [{ group, type, member }] : [];
  });
}

function source<Value>({ group, type }: Assignment, value: Value, detail?: string): Source<Value> {
  return { type, id: group.id, name: group.name, value, detail };
}

function resolveSources(sources: PermissionSource[], fallback: readonly PermissionSource[]) {
  const configured = sources.filter(item => item.value !== 'unset');
  const applied = configured.length ? configured : [...fallback];
  const first = applied[0];
  const unanimous = applied.every(item => item.value === first?.value && item.detail === first?.detail);
  const inherited = unanimous ? first?.value ?? 'unset' : 'conflict';
  return { inherited, applied, sources: [...sources, ...fallback] };
}

function overrideKey(id: string): OverrideKey | undefined {
  return overrideKeys.find(key => key === id);
}

export function readEmployeeOverrides(raw: unknown): EmployeeOverrides {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(Object.entries(raw).flatMap(([employeeId, entry]) => {
    if (!entry || typeof entry !== 'object') return [];
    const fields = overrideKeys.flatMap(key => entry[key] === 'allow' || entry[key] === 'deny' ? [[key, entry[key]]] : []);
    return fields.length ? [[employeeId, Object.fromEntries(fields)]] : [];
  }));
}

const groupCatalog = functionalGroupRights.flatMap(section => section.blocks.flatMap(block => block.rights.map(right => ({
  ...right, category: section.title, product: section.title === 'Чаты' || section.title === 'Встречи' ? section.title : undefined,
}))));
const sharedRoleRights = roleSections.flatMap(section => section.items.map(right => ({ ...right, category: section.title, product: section.product })));
const baselineProducts = [...productLabels, 'Диск'];
const meetingPreferenceKeys = ['autoRecord', 'autoTranscript', 'recordingAccess', 'camera', 'microphone'] as const;

function groupRight(assignment: Assignment, key: string) {
  const right = groupCatalog.find(item => item.key === key);
  if (!right) return [];
  const details = getDetails(assignment.group);
  return [source(assignment, groupState(details.multiPermissions, key, right.legacy ? details.permissions[right.key] : false))];
}

function communication(assignment: Assignment, all: readonly Group[]) {
  const details = getDetails(assignment.group);
  const state = assignment.type === 'role'
    ? communicationState(roleConfig(assignment.group), details.permissions)
    : groupState(details.multiPermissions, 'communication', details.permissions.communication !== 'none');
  const { communication: scope, communicationGroups } = details.permissions;
  const names = communicationGroups.map(id => all.find(group => group.id === id)?.name ?? 'Недоступное назначение').sort();
  const detail = state !== 'allow' ? undefined : scope === 'groups'
    ? (assignment.type === 'role' ? 'Выбранные роли · ' : 'Выбранные группы · ') + (names.join(', ') || 'Не выбраны')
    : 'Все сотрудники';
  return source(assignment, state, detail);
}

function preferenceValue(key: keyof EmployeeSettings, assignment: Assignment): PreferenceValue | undefined {
  const config = roleConfig(assignment.group);
  const value = key === 'recordingAccess' ? recordingValue(config) : preferenceState(key, config);
  if (value === 'unset') return undefined;
  return key === 'recordingAccess' ? value as PreferenceValue : value === 'allow';
}

export function resolveEmployeeAccess({ employee, roles, groups, defaults, organization, overrides, meetingSsoRequired, mobileBrowser }: AccessInput) {
  const assignedRoles = findAssignments(roles, employee.id, 'role');
  const memberships = findAssignments(groups, employee.id, 'group');
  const active = employee.status === 'active';
  const internal = active && employee.role !== 'guest';
  const everyone = groups.find(group => group.systemGroup === 'everyone');
  const baseline: Assignment | undefined = everyone && internal ? { group: normalizeBaseline(everyone), type: 'baseline' } : undefined;
  const systemType = employee.role === 'admin' ? 'administrator' : employee.role;
  const system = active ? groups.find(group => group.systemGroup === systemType) : undefined;
  const isOrdinary = active && employee.role === 'employee';
  const systemAccess: PermissionSource[] = !active
    ? [{ type: 'system', name: 'Вступление в организацию не завершено', value: 'unknown' }]
    : !isOrdinary ? [{ type: 'system', name: system?.name ?? 'Системная учётная запись', id: system?.id, value: 'unknown' }] : [];
  const sourcesRoles = internal ? assignedRoles : [];
  const sourcesGroups = internal ? memberships : [];
  const assignments = [...sourcesRoles, ...sourcesGroups];
  const productsByName = new Map([...new Set([...roleProducts, ...baselineProducts])].map(name => {
    const sources = sourcesRoles.map(assignment => {
      const details = getDetails(assignment.group);
      return source(assignment, productState(name, roleConfig(assignment.group), details.products));
    });
    const groupProduct = (assignment: Assignment) => {
      const details = getDetails(assignment.group);
      return source(assignment, groupState(details.multiPermissions, 'product:' + name, !!details.products[name]));
    };
    if (baselineProducts.includes(name)) sources.push(...sourcesGroups.map(groupProduct));
    const fallback = baseline && baselineProducts.includes(name) ? [groupProduct(baseline)] : [];
    return [name, resolveSources(sources, fallback)] as const;
  }));

  function permission(input: Pick<EffectivePermission, 'id' | 'label' | 'category' | 'description' | 'product'>,
    contributors: PermissionSource[], fallback: PermissionSource[] = []): EffectivePermission {
    const { inherited, applied, sources } = resolveSources(contributors, fallback);
    const product = input.product ? productsByName.get(input.product) : undefined;
    const key = overrideKey(input.id);
    const override = key && Object.hasOwn(overrides ?? {}, key) ? overrides?.[key] ?? 'inherit' : 'inherit';
    const productBlocked = product && product.inherited !== 'allow';
    let restriction: string | undefined;
    if (systemAccess.length) restriction = 'Применяются системные ограничения. Полный доступ этой учётной записи не рассчитан.';
    else if (productBlocked) restriction = product.inherited === 'deny' ? 'Доступ к продукту запрещён в конфигурации.' : 'Доступ к продукту не подтверждён.';
    else if (inherited === 'conflict') restriction = 'Источники задают разные значения или области действия. Правило приоритета не определено.';
    else if (!key) restriction = 'Индивидуальное переопределение этого права недоступно.';
    else if (!employeeAccessExperiment.personalPermissions || inherited === 'unset') restriction = 'Для исключения нужно определённое унаследованное значение.';
    const overrideApplied = override !== 'inherit' && !restriction;
    const effective = systemAccess.length ? 'unknown'
      : productBlocked ? product.inherited === 'deny' ? 'deny' : 'unknown'
      : overrideApplied ? override : inherited;
    const limitations: PermissionSource[] = systemAccess.length ? systemAccess : productBlocked
      ? [{ type: 'product', name: input.product!, value: product.inherited }] : [];
    const personal: PermissionSource[] = overrideApplied ? [{ type: 'personal', name: 'Индивидуальное переопределение', value: override }] : [];
    return { ...input, inherited, effective, sources: [...sources, ...limitations, ...personal],
      applied: [...(limitations.length ? limitations : applied), ...personal], override, overrideApplied, overrideKey: key, restriction };
  }

  const rights = sharedRoleRights.map(right => {
    const contributors = sourcesRoles.map(assignment => {
      const config = roleConfig(assignment.group);
      const value = permissionState(right, config, getDetails(assignment.group).permissions);
      return source(assignment, value, right.scope && value === 'allow' ? right.scope[rightScope(right, config) === 'own' ? 0 : 1] : undefined);
    });
    if (right.legacy) contributors.push(...sourcesGroups.flatMap(group => groupRight(group, right.legacy!)).map(item =>
      right.legacy === 'editAllEvents' && right.scope && item.value === 'allow' ? { ...item, detail: right.scope[1] } : item));
    const defaultsForRight = baseline && right.legacy ? groupRight(baseline, right.legacy) : [];
    // Organization As-Is controls remain a separate comparison. Show them when Everyone has no value.
    if (!defaultsForRight.length && internal && right.legacy && Object.hasOwn(organization.rights, right.legacy)) {
      const value = organization.rights[right.legacy as keyof OrganizationState['rights']];
      defaultsForRight.push({ type: 'organization', name: 'Права организации', value: value ? 'allow' : 'deny' });
    }
    return permission({ id: right.key, label: right.label, category: right.category, product: right.product, description: right.description }, contributors, defaultsForRight);
  });
  for (const right of groupCatalog.filter(item => !item.legacy)) {
    rights.push(permission({ id: right.key, label: right.label, category: right.category, product: right.product, description: right.description },
      sourcesGroups.flatMap(group => groupRight(group, right.key)), baseline ? groupRight(baseline, right.key) : []));
  }
  rights.push(permission({ id: 'communication', label: 'Общение с сотрудниками', category: 'Чаты и коммуникация', product: 'Чаты' },
    assignments.map(assignment => communication(assignment, assignment.type === 'role' ? roles : groups)), baseline ? [communication(baseline, groups)] : []));
  for (const right of roleAdminRights) {
    rights.push(permission({ id: right.key, label: right.label, category: 'Административные разрешения', description: right.description },
      sourcesRoles.map(assignment => source(assignment, adminState(right.key, roleConfig(assignment.group))))));
  }

  const products = [...productsByName].map(([id, resolution]) => ({ id, ...resolution, effective: systemAccess.length ? 'unknown' as const : resolution.inherited }));
  const preferences = meetingPreferenceKeys.map((key): EmployeePreference => {
    const configured = assignments.flatMap(assignment => {
      const value = preferenceValue(key, assignment);
      return value === undefined ? [] : [source(assignment, value)];
    });
    const baselineValue = baseline ? preferenceValue(key, baseline) : undefined;
    const fallback = baseline && baselineValue !== undefined ? source(baseline, baselineValue)
      : { type: 'organization' as const, name: 'Настройки сотрудников по умолчанию', value: defaults[key] };
    const hasFallback = internal;
    const first = configured[0]?.value ?? (hasFallback ? fallback.value : undefined);
    const conflict = configured.some(item => item.value !== first);
    const inherited = conflict ? undefined : first;
    const individual = active ? employee.individualSettings?.[key] : undefined;
    return { key, inherited, individual, effective: individual ?? inherited, conflict, sources: [...configured, ...(hasFallback ? [fallback] : [])] };
  });
  const position = [...new Set([...assignedRoles, ...memberships].map(assignment => assignment.member?.position?.trim())
    .filter(value => value && value !== 'Назначение SSO' && value !== 'Админ организации'))];
  const restrictions = [
    ...(meetingSsoRequired ? ['Для мероприятий сотрудника требуется вход через SSO'] : []),
    ...(mobileBrowser === false ? ['Подключение к встречам через мобильный браузер отключено в организации'] : []),
  ];
  return { roles: assignedRoles, memberships, baseline, system, products, rights, preferences, restrictions,
    position: employee.position || (position.length === 1 ? position[0] : undefined) };
}

export type EmployeeAccess = ReturnType<typeof resolveEmployeeAccess>;

export function permissionSources(access: EmployeeAccess, assignment: Assignment) {
  return access.rights.flatMap(permission => permission.sources.flatMap(item =>
    item.type === assignment.type && item.id === assignment.group.id && item.value !== 'unset' ? [{ permission, source: item }] : []));
}
