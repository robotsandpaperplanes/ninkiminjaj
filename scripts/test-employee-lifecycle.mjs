import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPLOYEE_LIFECYCLE_STORAGE, createEmployeeLifecyclePolicy, employeeDeletionNotice, employeeRetentionDays, employeeRetentionLabel, isEmployeeLifecyclePolicy, loadEmployeeLifecyclePolicy, unfinishedTransferActions } from '../src/employee-lifecycle-model.ts';

test('Cloud deletion policy uses the approved ordered catalog and warning default', () => {
  assert.deepEqual(employeeRetentionDays, [0, 1, 7, 30, 60]);
  assert.deepEqual(unfinishedTransferActions.map(action => action.value), ['pause', 'delete-anyway']);
  const policy = createEmployeeLifecyclePolicy();
  assert(isEmployeeLifecyclePolicy(policy));
  assert.equal(employeeDeletionNotice(policy).severity, 'warning');
  assert.match(employeeDeletionNotice(policy).message, /через 30 дней$/);
  assert.match(employeeDeletionNotice(policy).detail, /приостановке удаления/);
});

test('each approved interval produces accurate wording, including immediate deletion', () => {
  assert.deepEqual(employeeRetentionDays.map(employeeRetentionLabel), ['Сразу', '1 день', '7 дней', '30 дней', '60 дней']);
  for (const retentionDays of employeeRetentionDays) {
    const notice = employeeDeletionNotice({ ...createEmployeeLifecyclePolicy(), retentionDays });
    assert.match(notice.message, new RegExp(retentionDays === 0 ? 'произойдёт сразу$' : `через ${employeeRetentionLabel(retentionDays)}$`));
  }
});

test('disabled policy hides enabled-only consequences and preserves dependent settings', () => {
  const policy = { ...createEmployeeLifecyclePolicy(), automaticDeletion: false, retentionDays: 7, unfinishedTransfer: 'delete-anyway' };
  const before = structuredClone(policy);
  assert.deepEqual(employeeDeletionNotice(policy), { severity: 'info', message: 'Автоматическое удаление сотрудников отключено' });
  assert.deepEqual(policy, before);
  const enabled = employeeDeletionNotice({ ...policy, automaticDeletion: true });
  assert.match(enabled.message, /через 7 дней$/);
  assert.match(enabled.detail, /даже если передача данных не завершена/);
  assert.doesNotMatch(enabled.detail, /приостанов/);
});

test('policy loading persists all supported configurations without employee data', () => {
  try {
    for (const retentionDays of employeeRetentionDays) for (const action of unfinishedTransferActions) for (const automaticDeletion of [true, false]) {
      const saved = { ...createEmployeeLifecyclePolicy(), automaticDeletion, retentionDays, unfinishedTransfer: action.value };
      globalThis.localStorage = { getItem: key => key === EMPLOYEE_LIFECYCLE_STORAGE ? JSON.stringify({ ...saved, employees: ['must-not-be-loaded'] }) : null };
      assert.deepEqual(loadEmployeeLifecyclePolicy(), saved);
    }
  } finally { delete globalThis.localStorage; }
});

test('invalid, unavailable or unsupported policy storage falls back safely', () => {
  try {
    for (const invalid of [null, [], {}, { ...createEmployeeLifecyclePolicy(), version: 2 }, { ...createEmployeeLifecyclePolicy(), automaticDeletion: 'yes' }, { ...createEmployeeLifecyclePolicy(), retentionDays: 90 }, { ...createEmployeeLifecyclePolicy(), unfinishedTransfer: 'unknown' }]) {
      assert.equal(isEmployeeLifecyclePolicy(invalid), false);
      globalThis.localStorage = { getItem: () => JSON.stringify(invalid) };
      assert.deepEqual(loadEmployeeLifecyclePolicy(), createEmployeeLifecyclePolicy());
    }
    globalThis.localStorage = { getItem: () => '{' };
    assert.deepEqual(loadEmployeeLifecyclePolicy(), createEmployeeLifecyclePolicy());
    globalThis.localStorage = { getItem: () => { throw new Error('restricted'); } };
    assert.deepEqual(loadEmployeeLifecyclePolicy(), createEmployeeLifecyclePolicy());
  } finally { delete globalThis.localStorage; }
  assert.deepEqual(loadEmployeeLifecyclePolicy(), createEmployeeLifecyclePolicy());
});
