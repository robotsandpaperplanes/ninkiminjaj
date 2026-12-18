import { CURRENT_ADMIN } from '../api-model';
import { initialGroups, organizationName, type Group } from '../data';
import type { Employee } from '../employee-data';
import { getDetails, productLabels, type Member } from '../group-model';
import { roleChanges, type RoleChange } from '../role-catalog';
import { roleConfig } from '../role-model';
import { communicationState, stateLabel } from '../role-states';
import { functionalGroupRights } from '../functional-group-rights';
import { permissionState as groupPermissionState } from '../multi-model';
import { cloudMemberId } from '../sso-sync-model';
import type { EmployeeOverrides, OverrideKey, OverrideValue } from './employee-access';

export const roleEventLabels = {
  'role.created': 'Роль создана',
  'role.deleted': 'Роль удалена',
  'role.renamed': 'Роль переименована',
  'role.permissions-changed': 'Права роли изменены',
  'role.assigned': 'Роль назначена',
  'role.revoked': 'Роль отозвана',
} as const;

export const cloudEventLabels = {
  ...roleEventLabels,
  'group.created': 'Группа создана',
  'group.deleted': 'Группа удалена',
  'group.members-changed': 'Состав группы изменён',
  'group.access-changed': 'Доступ группы изменён',
  'group.invitation-rotated': 'Ссылка-приглашение группы обновлена',
  'employee.permission-overridden': 'Индивидуальное разрешение изменено',
} as const;

type EventType = keyof typeof roleEventLabels;
type GroupEventType = Extract<keyof typeof cloudEventLabels, `group.${string}`>;
type EntitySnapshot = Readonly<{ id: string; name: string }>;
type RoleSnapshot = EntitySnapshot & Readonly<{ type: string; memberCount: number }>;
export type RoleAuditEvent = Readonly<{
  id: string;
  at: string;
  type: EventType;
  source: 'sample' | 'interaction' | 'scenario';
  result: 'success';
  actor: EntitySnapshot;
  organization: string;
  role: RoleSnapshot;
  employee?: EntitySnapshot;
  employees?: readonly EntitySnapshot[];
  changes: readonly Readonly<RoleChange>[];
}>;
type ResourceAuditEvent = Omit<RoleAuditEvent, 'type' | 'role'> & Readonly<{
  type: GroupEventType | 'employee.permission-overridden';
  object: EntitySnapshot;
}>;
export type CloudAuditEvent = RoleAuditEvent | ResourceAuditEvent;
export type RoleWorkingCopy = { roles: Group[]; events: readonly CloudAuditEvent[]; permissionOverrides?: EmployeeOverrides };
export type RoleUpdate = Group[] | ((previous: Group[]) => Group[]);

type AuditContext = {
  id: string;
  at: string;
  organization: string;
  employees: readonly Employee[];
  source: RoleAuditEvent['source'];
  actor?: EntitySnapshot;
};

const nameField = 'name';
const communicationGroupsField = 'communicationGroups';
const notApplicable = '—';
const roleType = (role: Group) => roleConfig(role).administrative ? 'Административная' : 'Пользовательская';

function event(context: AuditContext, type: EventType, role: Group, changes: RoleChange[], employees: EntitySnapshot[] = []): RoleAuditEvent {
  const employee = employees.length === 1 ? employees[0] : undefined;
  return {
    id: [context.id, type, role.id, ...(employee ? [employee.id] : [])].map(part => encodeURIComponent(part)).join(':'),
    at: context.at, source: context.source, type, result: 'success', actor: { ...(context.actor ?? CURRENT_ADMIN) },
    organization: context.organization,
    role: { id: role.id, name: role.name, type: roleType(role), memberCount: getDetails(role).members.length },
    ...(employee && { employee }),
    ...(employees.length > 1 && { employees }),
    changes,
  };
}

function roleLifecycle(context: AuditContext, type: 'role.created' | 'role.deleted', role: Group) {
  const creating = type === 'role.created';
  const values = [
    { field: nameField, label: 'Название роли', value: role.name },
    { field: 'administrative', label: 'Тип роли', value: roleType(role) },
    { field: 'memberCount', label: 'Сотрудников с ролью', value: String(getDetails(role).members.length) },
  ];
  return event(context, type, role, values.map(({ field, label, value }) => ({
    field, label, before: creating ? notApplicable : value, after: creating ? value : notApplicable,
  })));
}

function assignment(context: AuditContext, type: 'role.assigned' | 'role.revoked', role: Group, employees: EntitySnapshot[]) {
  const assigned = type === 'role.assigned';
  return event(context, type, role, [{
    field: 'assignment', label: 'Назначение роли',
    before: assigned ? 'Не назначена' : 'Назначена', after: assigned ? 'Назначена' : 'Не назначена',
  }], employees);
}

function memberIndex(role: Group): Map<string, Member> {
  return new Map(getDetails(role).members.map(member => [cloudMemberId(member), member]));
}

function employeeSnapshots(members: [string, Member][], employees: readonly Employee[]): EntitySnapshot[] {
  const namesById = new Map(employees.map(employee => [employee.id, employee.name]));
  return members.map(([id, member]) => ({ id, name: namesById.get(id) ?? member.name }));
}

function selectedCommunicationRoles(role: Group, roles: Group[]): string[] {
  const { permissions } = getDetails(role);
  return communicationState(roleConfig(role), permissions) === 'allow' && permissions.communication === 'groups'
    ? [...new Set(permissions.communicationGroups.filter(id => roles.some(role => role.id === id)))].sort() : [];
}

function scopeChange(before: Group, after: Group, previousRoles: Group[], nextRoles: Group[]): RoleChange[] {
  const previousIds = selectedCommunicationRoles(before, previousRoles);
  const nextIds = selectedCommunicationRoles(after, nextRoles);
  if (previousIds.length === nextIds.length && previousIds.every((id, index) => id === nextIds[index])) return [];
  const display = (ids: string[], roles: Group[]) => ids.map(id => roles.find(role => role.id === id)?.name ?? 'Недоступная роль').join(', ') || 'Не выбраны';
  return [{ field: communicationGroupsField, label: 'Роли для общения', before: display(previousIds, previousRoles), after: display(nextIds, nextRoles) }];
}

export function commitRoleUpdate(state: RoleWorkingCopy, update: RoleUpdate, context: AuditContext): RoleWorkingCopy {
  const roles = typeof update === 'function' ? update(state.roles) : update;
  const previousById = new Map(state.roles.map(role => [role.id, role]));
  const nextById = new Map(roles.map(role => [role.id, role]));
  const events: RoleAuditEvent[] = [];
  for (const before of state.roles) {
    if (!nextById.has(before.id)) events.push(roleLifecycle(context, 'role.deleted', before));
  }
  for (const after of roles) {
    const before = previousById.get(after.id);
    if (!before) {
      events.push(roleLifecycle(context, 'role.created', after));
      continue;
    }
    if (before === after) continue;
    const changes = roleChanges(before, after);
    if (before.name !== after.name) events.push(event(context, 'role.renamed', after, [{
      field: nameField, label: 'Название роли', before: before.name, after: after.name,
    }]));
    const rights = changes.filter(({ field }) => field !== nameField && field !== communicationGroupsField
      && (!field.startsWith('preferences.') || field === 'preferences.recordingAccess'));
    rights.push(...scopeChange(before, after, state.roles, roles));
    if (rights.length) events.push(event(context, 'role.permissions-changed', after, rights));
    const previousMembers = memberIndex(before);
    const nextMembers = memberIndex(after);
    const added = [...nextMembers].filter(([id]) => !previousMembers.has(id));
    const removed = [...previousMembers].filter(([id]) => !nextMembers.has(id));
    if (added.length) events.push(assignment(context, 'role.assigned', after, employeeSnapshots(added, context.employees)));
    if (removed.length) events.push(assignment(context, 'role.revoked', after, employeeSnapshots(removed, context.employees)));
  }
  return { ...state, roles, events: events.length ? [...events, ...state.events] : state.events };
}

export function auditObject(record: CloudAuditEvent) {
  return 'role' in record ? record.role : record.object;
}

export function activityByActor(events: readonly CloudAuditEvent[], actorId: string) {
  return events.filter(record => record.actor.id === actorId).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

function resourceEvent(context: AuditContext, type: ResourceAuditEvent['type'], object: EntitySnapshot, changes: RoleChange[], employees: EntitySnapshot[] = []): ResourceAuditEvent {
  return {
    id: [context.id, type, object.id].map(part => encodeURIComponent(part)).join(':'),
    at: context.at, source: context.source, type, result: 'success', actor: { ...(context.actor ?? CURRENT_ADMIN) },
    organization: context.organization, object, changes,
    ...(employees.length === 1 && { employee: employees[0] }),
    ...(employees.length > 1 && { employees }),
  };
}

export function recordPermissionOverride(state: RoleWorkingCopy, context: AuditContext, employee: Employee, key: OverrideKey,
  label: string, value: OverrideValue): RoleWorkingCopy {
  const previous = state.permissionOverrides && Object.hasOwn(state.permissionOverrides, employee.id) ? state.permissionOverrides[employee.id] : undefined;
  const before = previous?.[key] ?? 'inherit';
  if (value === before) return state;
  const next = { ...previous };
  if (value === 'inherit') delete next[key];
  else next[key] = value;
  const permissionOverrides = { ...state.permissionOverrides, [employee.id]: next };
  if (!Object.keys(next).length) delete permissionOverrides[employee.id];
  const labels = { inherit: 'Наследовать', allow: 'Разрешить', deny: 'Запретить' };
  const target = { id: employee.id, name: employee.name };
  const record = resourceEvent(context, 'employee.permission-overridden', target, [
    { field: key, label, before: labels[before], after: labels[value] },
  ], [target]);
  return { ...state, permissionOverrides, events: [record, ...state.events] };
}

export function groupAuditEvents(before: readonly Group[], after: readonly Group[], context: AuditContext, mode: 'legacy' | 'multi' = 'multi'): CloudAuditEvent[] {
  const results: CloudAuditEvent[] = [];
  for (const group of before) {
    if (!after.some(next => next.id === group.id)) {
      results.push(resourceEvent(context, 'group.deleted', { id: group.id, name: group.name }, []));
    }
  }
  for (const group of after) {
    const previous = before.find(candidate => candidate.id === group.id);
    if (previous === group) continue;
    const object = { id: group.id, name: group.name };
    if (!previous) {
      results.push(resourceEvent(context, 'group.created', object, []));
      continue;
    }
    const a = memberIndex(previous);
    const b = memberIndex(group);
    const added = [...b].filter(([id]) => !a.has(id));
    const removed = [...a].filter(([id]) => !b.has(id));
    if (added.length || removed.length) {
      results.push(resourceEvent(context, 'group.members-changed', object, [
        { field: 'members', label: 'Состав группы', before: String(a.size), after: String(b.size) },
        ...added.map(([id, member]) => ({ field: 'added.' + id, label: 'Добавлен сотрудник', before: '—', after: member.name })),
        ...removed.map(([id, member]) => ({ field: 'removed.' + id, label: 'Исключён сотрудник', before: member.name, after: '—' })),
      ], employeeSnapshots([...added, ...removed], context.employees)));
    }
    const original = getDetails(previous);
    const next = getDetails(group);
    if (original.inviteToken !== next.inviteToken) {
      results.push(resourceEvent(context, 'group.invitation-rotated', object, [
        { field: 'invitation', label: 'Ссылка-приглашение', before: 'Предыдущая ссылка', after: 'Новая ссылка' },
      ]));
    }
    const displayState = (details: typeof original, key: string, enabled: boolean) => mode === 'multi'
      ? groupPermissionState(details.multiPermissions, key, enabled) : enabled ? 'allow' : 'deny';
    const changes: RoleChange[] = [];
    const add = (field: string, label: string, before: string, after: string) => {
      if (before !== after) changes.push({ field, label, before, after });
    };
    add('name', 'Название группы', previous.name, group.name);
    add('manager', 'Менеджер группы', previous.manager || '—', group.manager || '—');
    for (const section of functionalGroupRights) for (const block of section.blocks) for (const right of block.rights) {
      if (mode === 'legacy' && !right.legacy) continue;
      const state = (details: typeof original) => stateLabel(displayState(details, right.key, right.legacy === true && details.permissions[right.key]));
      add(right.key, right.label, state(original), state(next));
    }
    for (const product of [...productLabels, 'Диск']) {
      const state = (details: typeof original) => stateLabel(displayState(details, 'product:' + product, !!details.products[product]));
      add('product:' + product, 'Доступ · ' + product, state(original), state(next));
    }
    const communication = (details: typeof original) => {
      const state = displayState(details, 'communication', details.permissions.communication !== 'none');
      if (state !== 'allow') return stateLabel(state);
      return details.permissions.communication === 'groups' ? 'Выбранные группы' : 'Все сотрудники';
    };
    add('communication', 'Общение с сотрудниками', communication(original), communication(next));
    const scopes = (details: typeof original, groups: readonly Group[]) => {
      if (communication(details) !== 'Выбранные группы') return [];
      return [...new Set(details.permissions.communicationGroups)].sort().flatMap(id => {
        const target = groups.find(item => item.id === id);
        return target ? [{ id, name: target.name }] : [];
      });
    };
    const oldScope = scopes(original, before);
    const newScope = scopes(next, after);
    if (oldScope.length !== newScope.length || oldScope.some((item, index) => item.id !== newScope[index].id)) {
      changes.push({ field: 'communicationGroups', label: 'Группы для общения',
        before: oldScope.map(item => item.name).join(', ') || 'Не выбраны',
        after: newScope.map(item => item.name).join(', ') || 'Не выбраны' });
    }
    if (changes.length) results.push(resourceEvent(context, 'group.access-changed', object, changes));
  }
  return results;
}

export function sampleRoleEvents(employees: readonly Employee[]): CloudAuditEvent[] {
  const [, sales, research, office] = initialGroups;
  const members = memberIndex(sales);
  const employeeId = 'employee-001';
  const member = members.get(employeeId);
  const context = (day: number): AuditContext => ({
    id: 'sample-' + day, at: `2026-11-${day}T08:30:00.000Z`, source: 'sample', organization: organizationName, employees,
  });
  const officeDetails = getDetails(office);
  const salesDetails = getDetails(sales);
  const snapshots: CloudAuditEvent[] = [
    ...commitRoleUpdate(
      { roles: [{ ...research, name: 'Исследования и разработки' }], events: [] },
      [research], context(18),
    ).events,
    ...commitRoleUpdate(
      { roles: [{ ...office, details: { ...officeDetails, role: {
        ...roleConfig(office), permissionStates: { createChannels: 'deny' },
      } } }], events: [] },
      [office],
      context(16),
    ).events,
    roleLifecycle(context(12), 'role.created', { ...sales, count: 0, details: { ...salesDetails, members: [] } }),
  ];
  if (member) {
    snapshots.push(
      assignment(context(20), 'role.assigned', sales, employeeSnapshots([...members].slice(0, 3), employees)),
      assignment(context(19), 'role.revoked', sales, employeeSnapshots([[employeeId, member]], employees)),
    );
  }
  const exampleActor = employees.find(employee => employee.id === employeeId);
  const exampleTarget = members.get('employee-004');
  if (exampleActor && exampleTarget) {
    const actor = { id: exampleActor.id, name: exampleActor.name };
    snapshots.push(
      assignment({ ...context(21), actor }, 'role.assigned', sales, employeeSnapshots([['employee-004', exampleTarget]], employees)),
      ...groupAuditEvents([], [office], { ...context(22), actor }),
    );
  }
  return snapshots;
}

export function isStoredRoleEvent(value: unknown): value is CloudAuditEvent {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<RoleAuditEvent & { object: EntitySnapshot }>;
  const entity = (item: EntitySnapshot | undefined) => !!item && typeof item.id === 'string' && typeof item.name === 'string';
  return typeof record.id === 'string' && typeof record.at === 'string' && Number.isFinite(Date.parse(record.at))
    && typeof record.type === 'string' && Object.hasOwn(cloudEventLabels, record.type)
    && record.source === 'interaction' && record.result === 'success'
    && entity(record.actor) && typeof record.organization === 'string'
    && (Object.hasOwn(roleEventLabels, record.type)
      ? record.role !== undefined && entity(record.role) && typeof record.role.type === 'string' && Number.isInteger(record.role.memberCount)
      : entity(record.object))
    && (record.employee === undefined || entity(record.employee))
    && (record.employees === undefined || (Array.isArray(record.employees) && record.employees.every(entity)))
    && Array.isArray(record.changes) && record.changes.every(change => change && typeof change.field === 'string'
      && typeof change.label === 'string' && typeof change.before === 'string' && typeof change.after === 'string');
}
