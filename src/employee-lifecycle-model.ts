// Shared Cloud policy metadata only; no employee deletion or transfer executor is connected.
export const EMPLOYEE_LIFECYCLE_STORAGE = 'mts-link-cloud-employee-lifecycle-v1';
export const employeeRetentionDays = [0, 1, 7, 30, 60] as const;
export const unfinishedTransferActions = [
  { value: 'pause', label: 'Приостановить удаление' },
  { value: 'delete-anyway', label: 'Удалить в любом случае' },
] as const;
export type EmployeeLifecyclePolicy = {
  version: 1;
  automaticDeletion: boolean;
  retentionDays: typeof employeeRetentionDays[number];
  unfinishedTransfer: typeof unfinishedTransferActions[number]['value'];
};

export function createEmployeeLifecyclePolicy(): EmployeeLifecyclePolicy {
  return { version: 1, automaticDeletion: true, retentionDays: 30, unfinishedTransfer: 'pause' };
}
export function isEmployeeLifecyclePolicy(value: unknown): value is EmployeeLifecyclePolicy {
  const policy = value as EmployeeLifecyclePolicy | null;
  return !!policy && policy.version === 1 && typeof policy.automaticDeletion === 'boolean'
    && employeeRetentionDays.some(days => days === policy.retentionDays)
    && unfinishedTransferActions.some(action => action.value === policy.unfinishedTransfer);
}
export function loadEmployeeLifecyclePolicy(): EmployeeLifecyclePolicy {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(EMPLOYEE_LIFECYCLE_STORAGE) ?? 'null');
    if (isEmployeeLifecyclePolicy(saved)) {
      return { version: 1, automaticDeletion: saved.automaticDeletion, retentionDays: saved.retentionDays, unfinishedTransfer: saved.unfinishedTransfer };
    }
  } catch { /* A restricted browser retains in-memory editing. */ }
  return createEmployeeLifecyclePolicy();
}
export function employeeRetentionLabel(days: number): string {
  if (days === 0) return 'Сразу';
  const last = days % 10;
  const lastTwo = days % 100;
  return `${days} ${last === 1 && lastTwo !== 11 ? 'день' : last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? 'дня' : 'дней'}`;
}
export function employeeDeletionNotice(policy: EmployeeLifecyclePolicy): { severity: 'info' | 'warning'; message: string; detail?: string } {
  if (!policy.automaticDeletion) return { severity: 'info', message: 'Автоматическое удаление сотрудников отключено' };
  return {
    severity: 'warning',
    message: `Автоматическое удаление сотрудников активно — оно произойдёт ${policy.retentionDays === 0 ? 'сразу' : `через ${employeeRetentionLabel(policy.retentionDays)}`}`,
    detail: policy.unfinishedTransfer === 'pause' ? 'Незавершённая передача данных приведёт к приостановке удаления' : 'Сотрудники будут удалены, даже если передача данных не завершена',
  };
}
