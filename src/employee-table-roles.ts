import type { Group } from './data';
import type { Employee } from './employee-data';
import { systemGroups } from './multi-model';
import { cloudMemberId } from './sso-sync-model';

export function indexEmployeeRoles(roles: readonly Group[]) {
  const byEmployee = new Map<string, Map<string, string>>();
  for (const role of roles) {
    if (role.systemGroup) continue;
    for (const member of role.details?.members ?? []) {
      const employeeId = cloudMemberId(member);
      const assignments = byEmployee.get(employeeId) ?? new Map<string, string>();
      assignments.set(role.id, role.name);
      byEmployee.set(employeeId, assignments);
    }
  }
  return byEmployee;
}

export function displayedEmployeeRoles(employee: Employee, index: ReturnType<typeof indexEmployeeRoles>): [id: string, label: string][] {
  if (employee.status !== 'active') return [];
  const assigned = [...(index.get(employee.id) ?? [])];
  if (employee.role === 'guest') return assigned;
  const baseline = systemGroups.everyone.name;
  return [[baseline, baseline], ...assigned.filter(([, label]) => label.toLowerCase() !== baseline)];
}
