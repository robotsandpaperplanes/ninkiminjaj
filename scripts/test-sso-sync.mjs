import test from 'node:test';
import assert from 'node:assert/strict';
import { createSyncState, connectorError, compatibleTypes, previewRule, startRule, advanceSync, startConnector, loadSyncState, SYNC_STORAGE, emptyRule, newCondition, cloudMemberId } from '../src/sso-sync-model.ts';
import { createEmployeeDatabase } from '../src/employee-data.ts';
import { initialGroups } from '../src/data.ts';
import { hydrateGroup } from '../src/group-model.ts';

const now = Date.now();
function fixture() {
  const state = createSyncState(now);
  const groups = structuredClone(initialGroups).map(hydrateGroup);
  const employees = createEmployeeDatabase().employees;
  const rule = { ...emptyRule(), id: 'test-rule', name: 'Test rule', connectorId: state.connectors[0].id, targetId: 'education', conditions: [{ ...newCondition(), type: 'attribute', attribute: 'city', value: 'Санкт-Петербург' }] };
  return { state, groups, employees, rule };
}
function preview(f) { const result = previewRule(f.rule, f.state, f.employees, f.groups, now); assert.equal(typeof result, 'object', String(result)); return result; }
function apply(f) {
  const started = startRule(f.state, preview(f), f.employees, f.groups, now);
  assert.equal(typeof started, 'object', String(started));
  const finished = advanceSync(started, f.groups, f.employees, now + 2400);
  return { ...f, state: finished.state, groups: finished.groups };
}
const count = (result, category) => result.rows.filter(row => row.category === category).length;

test('preview computes all categories by explicit IDs without modifying source or groups', () => {
  const f = fixture(); const before = structuredClone(f);
  const result = preview(f);
  assert.equal(count(result, 'add'), 3); assert.equal(count(result, 'missing'), 1); assert.equal(count(result, 'error'), 1);
  assert.deepEqual(f, before);
  f.employees.find(employee => employee.id === 'employee-001').email = 'renamed@company.example';
  assert(preview(f).rows.some(row => row.employeeId === 'employee-001' && row.category === 'add'));
});

test('structured AD and attribute conditions respect AND/OR and connector group selection', () => {
  const f = fixture();
  f.rule.conditions.push({ ...newCondition(), type: 'attribute', attribute: 'dept', value: 'salt' });
  assert.equal(count(preview(f), 'add'), 2);
  f.rule.logic = 'or';
  assert.equal(count(preview(f), 'add'), 3);
  f.rule.conditions = [{ ...newCondition(), type: 'group', groupId: 'ad-office' }];
  assert.equal(count(preview(f), 'add'), 1);
  f.state.connectors[0].groupIds = [];
  assert.match(previewRule(f.rule, f.state, f.employees, f.groups), /группу LDAP/);
});

test('confirmed operation delays membership commit and records partial results with accurate counts', () => {
  const f = fixture(); const result = preview(f);
  const started = startRule(f.state, result, f.employees, f.groups, now);
  assert.equal(started.operations[0].status, 'running');
  assert.equal(advanceSync(started, f.groups, f.employees, now + 2399).groups, f.groups);
  const finished = advanceSync(started, f.groups, f.employees, now + 2400);
  assert.equal(finished.state.operations[0].status, 'partial');
  assert.equal(finished.groups.find(group => group.id === 'education').count, 3);
  assert.equal(count(finished.state.operations[0].result, 'add'), 3);
  assert.equal(finished.state.rules.find(rule => rule.id === f.rule.id).status, 'error');
  assert.equal(advanceSync(finished.state, finished.groups, f.employees, now + 5000).state, finished.state);
});

test('mixed mode removes only rule-owned membership and preserves permissions, manual and unrelated groups', () => {
  let f = fixture();
  const target = f.groups.find(group => group.id === 'education');
  target.details.members.push({ id: 'manual-example', name: 'Ручное назначение', email: 'manual@company.example', position: '', source: 'manual' }); target.count = 1;
  const unaffected = structuredClone(f.groups.filter(group => group.id !== target.id));
  const rights = structuredClone(target.details.permissions);
  f = apply(f);
  f.rule = { ...f.state.rules.find(rule => rule.id === f.rule.id), conditions: [{ ...newCondition(), type: 'attribute', attribute: 'city', value: 'Москва' }] };
  assert.equal(count(preview(f), 'remove'), 3);
  f = apply(f);
  const members = f.groups.find(group => group.id === target.id).details.members;
  assert.deepEqual(members.map(member => member.id), ['manual-example', 'employee-006']);
  assert.deepEqual(f.groups.find(group => group.id === target.id).details.permissions, rights);
  assert.deepEqual(f.groups.filter(group => group.id !== target.id), unaffected);
});

test('repeated application is idempotent and history retains executed configuration after edits', () => {
  let f = apply(fixture()); const historical = structuredClone(f.state.operations[0]);
  f.rule = { ...f.state.rules.find(rule => rule.id === f.rule.id), name: 'Changed rule' };
  assert.equal(count(preview(f), 'add'), 0);
  f = apply(f);
  assert.equal(f.groups.find(group => group.id === 'education').count, 3);
  assert.deepEqual(f.state.operations[1], historical);
  assert.notEqual(f.state.operations[0].id, historical.id);
});

test('overlapping rules retain memberships until all their owners release them', () => {
  let f = apply(fixture());
  const firstId = f.rule.id;
  f.rule = { ...f.rule, id: 'second-rule', name: 'Second', managedIds: [] };
  f = apply(f);
  assert.equal(f.state.rules.find(rule => rule.id === 'second-rule').managedIds.length, 3);
  f.rule = { ...f.state.rules.find(rule => rule.id === firstId), conditions: [{ ...newCondition(), type: 'attribute', value: 'Москва' }] };
  assert.equal(count(preview(f), 'remove'), 0);
  f = apply(f);
  assert.equal(f.groups.find(group => group.id === 'education').count, 4);
});

test('stale preview, concurrent target operations, and changed in-flight membership cannot silently overwrite groups', () => {
  const f = fixture(); const result = preview(f);
  f.groups.find(group => group.id === 'education').details.members.push({ id: 'new-manual', name: 'Manual', email: '', position: '', source: 'manual' });
  assert.match(startRule(f.state, result, f.employees, f.groups, now), /Данные изменились/);
  const refreshed = preview(f);
  const started = startRule(f.state, refreshed, f.employees, f.groups, now);
  assert.match(startRule(started, refreshed, f.employees, f.groups, now), /Дождитесь/);
  f.groups.find(group => group.id === 'education').details.members.push({ id: 'other', name: 'Other', email: '', position: '', source: 'manual' });
  const finished = advanceSync(started, f.groups, f.employees, now + 2400);
  assert.equal(finished.groups, f.groups);
  assert.equal(finished.state.operations[0].status, 'error');
  assert.equal(count(finished.state.operations[0].result, 'add'), 0);
});

test('invalid LDAP rows and unresolved current identities never remove their earlier rule-owned memberships', () => {
  const f = fixture();
  f.state.rules.push({ ...f.rule, managedIds: ['employee-002', 'employee-001'] });
  const target = f.groups.find(group => group.id === 'education');
  target.details.members = ['employee-002', 'employee-001'].map(id => ({ ...f.employees.find(employee => employee.id === id), position: '', source: 'sso' }));
  f.employees = f.employees.filter(employee => employee.id !== 'employee-001');
  const result = preview(f);
  assert.equal(count(result, 'remove'), 0);
  assert(result.desiredIds.includes('employee-002')); assert(result.desiredIds.includes('employee-001'));
});

test('legacy members use a curated crosswalk without migrating the independent group directory', () => {
  const f = fixture(); f.rule.targetId = 'sales';
  const result = preview(f);
  assert(result.rows.some(row => row.employeeId === 'employee-001' && row.category === 'unchanged'));
  assert(result.rows.some(row => row.employeeId === 'employee-004' && row.category === 'unchanged'));
  assert.equal(cloudMemberId({ id: 'unmapped' }), 'unmapped');
});

test('connector compatibility and field validation reject incompatible types and malformed ports', () => {
  const { state } = fixture();
  assert.deepEqual(compatibleTypes(state.connectors), ['mts']);
  assert.match(connectorError({ ...state.connectors[0], type: 'local' }, state), /того типа/);
  assert.match(connectorError({ ...state.connectors[0], port: '389.5' }, state), /Порт/);
  assert.match(connectorError({ ...state.connectors[0], host: 'https://ldap.company.example' }, state), /без протокола/);
  assert.equal(connectorError(state.connectors[0], state), '');
  assert.deepEqual(compatibleTypes([{ ...state.connectors[0], type: 'local' }]), ['local']);
});

test('disabled/missing sources and nonexistent or unavailable destinations cannot preview or apply', () => {
  const f = fixture();
  for (const rule of [{ ...f.rule, connectorId: f.state.connectors[3].id }, { ...f.rule, connectorId: 'missing' }, { ...f.rule, targetId: 'missing' }, { ...f.rule, targetType: 'channel' }, { ...f.rule, targetType: 'chat' }, { ...f.rule, conditions: [] }]) assert.equal(typeof previewRule(rule, f.state, f.employees, f.groups), 'string');
  assert.equal(typeof startConnector(f.state, f.state.connectors[3].id), 'string');
});

test('operations resume from persisted snapshots and connector runs never apply membership rules', () => {
  const f = fixture(); const started = startRule(f.state, preview(f), f.employees, f.groups, now);
  globalThis.localStorage = { getItem: key => key === SYNC_STORAGE ? JSON.stringify(started) : null };
  const loaded = loadSyncState();
  assert.equal(loaded.operations[0].status, 'running');
  assert.equal(advanceSync(loaded, f.groups, f.employees, now + 2500).groups.find(group => group.id === 'education').count, 3);
  for (const connector of f.state.connectors.slice(0, 2)) {
    const run = startConnector(f.state, connector.id, now);
    const finished = advanceSync(run, f.groups, f.employees, now + 2500);
    assert.equal(finished.groups, f.groups);
    assert.equal(finished.state.operations[0].status, connector.status === 'problem' ? 'error' : 'success');
  }
  delete globalThis.localStorage;
});

test('working-copy loading excludes password/token text and tolerates malformed or unavailable storage', () => {
  const f = fixture(); f.state.connectors[0].password = 'must-not-persist'; f.state.connectors[0].token = 'must-not-persist';
  globalThis.localStorage = { getItem: () => JSON.stringify(f.state) };
  assert(!JSON.stringify(loadSyncState()).includes('must-not-persist'));
  f.state.rules[0].conditions = [null];
  assert.equal(loadSyncState().operations.length, 0);
  globalThis.localStorage = { getItem: () => { throw new Error('blocked'); } };
  assert.equal(loadSyncState().connectors.length, 4);
  delete globalThis.localStorage;
});


test('an authorized exclusion clears a removed manager using the existing membership invariant', () => {
  let f = apply(fixture());
  const target = f.groups.find(group => group.id === 'education');
  target.manager = target.details.members.find(member => member.id === 'employee-001').name;
  f.rule = { ...f.state.rules.find(rule => rule.id === f.rule.id), conditions: [{ ...newCondition(), type: 'attribute', attribute: 'city', value: 'Москва' }] };
  f = apply(f);
  assert.equal(f.groups.find(group => group.id === 'education').manager, '');
});
