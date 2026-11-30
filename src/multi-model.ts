import type { Group } from './data';
import { getDetails, productLabels, hydrateGroup } from './group-model';
import { everyoneSettings, roleConfig } from './role-model';
import { functionalGroupRights } from './functional-group-rights';
export type PermissionState = 'deny' | 'unset' | 'allow';
export const systemGroups = {
  owner: { name: 'Владелец организации', color: 'warning', caption: 'Системная · владелец', description: 'Владелец назначается на уровне организации. Его полномочия не ограничиваются обычными группами.' },
  administrator: { name: 'Администратор организации', color: 'secondary', caption: 'Системная · администратор', description: 'Администратор назначается на уровне организации. Ограничения обычных групп на него не действуют.' },
  everyone: { name: '@everyone', color: 'info', caption: 'Системная · по умолчанию', description: 'Разрешения по умолчанию для сотрудников. Используются, если ни одна из их групп не задала значение. На гостей не распространяются.' },
  guest: { name: 'Гость', color: 'default', caption: 'Системная · гость', description: 'Гостевой доступ определяется отдельно. Группы сотрудников и @everyone на гостей не распространяются.' },
} as const;
export function ensureSystemGroups(groups: Group[]): Group[] {
  const system = (type: NonNullable<Group['systemGroup']>) => {
    const existing = groups.find(g => g.systemGroup === type);
    if (existing) return normalizeBaseline({ ...existing, name: systemGroups[type].name });
    const group = hydrateGroup({ id: 'multi-system-' + type, systemGroup: type, kind: 'system', name: systemGroups[type].name, manager: '', count: 0 });
    group.details!.synced = false;
    group.details!.permissions.communication = 'all';
    return normalizeBaseline(group);
  };
  return [system('owner'), system('administrator'), ...groups.filter(g => !g.systemGroup), system('everyone'), system('guest')];
}
export function permissionState(values: Record<string, PermissionState> | undefined, key: string, legacy: boolean): PermissionState {
  // A previously disabled switch did not explicitly prohibit access.
  return values?.[key] ?? (legacy ? 'allow' : 'unset');
}

// Normalize only the baseline. Custom legacy false retains permissionState's unset semantics.
export function normalizeBaseline(group: Group): Group {
  if (group.systemGroup !== 'everyone') return group;
  const details = getDetails(group);
  const states = { ...details.multiPermissions };
  for (const section of functionalGroupRights) for (const block of section.blocks) for (const right of block.rights) {
    const fallback = right.legacy ? details.permissions[right.key] : true;
    states[right.key] = (states[right.key] === 'unset' || states[right.key] === undefined)
      ? (fallback ? 'allow' : 'deny') : states[right.key];
  }
  for (const product of [...productLabels, 'Диск']) {
    const key = 'product:' + product;
    if (!states[key] || states[key] === 'unset') states[key] = details.products[product] ? 'allow' : 'deny';
  }
  if (!states.communication || states.communication === 'unset') states.communication = details.permissions.communication === 'none' ? 'deny' : 'allow';
  states['setting:invitation'] = 'allow';
  const role = roleConfig(group);
  const preferences = { ...everyoneSettings, ...role.preferences };
  const settingStates = { ...role.settingStates };
  for (const key of Object.keys(preferences) as (keyof typeof preferences)[]) {
    if (key === 'recordingAccess') continue;
    const configured = settingStates[key];
    if (configured && configured !== 'unset') preferences[key] = configured === 'allow';
    settingStates[key] = preferences[key] ? 'allow' : 'deny';
  }
  return { ...group, details: { ...details, multiPermissions: states,
    meetingInvitationType: details.meetingInvitationType ?? 'shared',
    role: { ...role, preferences, settingStates, recordingAccessUnset: false } } };
}
