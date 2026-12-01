import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute, routePath, switchModeRoute, onPremLabels } from '../src/app/routes.ts';
import { deriveOverview, licenseDateState, recordTime } from '../src/on-prem/lab/overview-model.ts';
import { inventoryFor, initialServiceStates, buildPlan, newOperation, advanceOperation, applyOperationStates } from '../src/on-prem/solution-model.ts';
import { createServerRegistry } from '../src/on-prem/servers-model.ts';

const solutionKey = 'mts-link-on-prem-solution-v1';
function solution(scenario = 'distributed') {
  const inventory = inventoryFor(scenario);
  return { version: 1, scenario, scope: 'solution', target: '', action: 'off', states: initialServiceStates(inventory, scenario), operations: [] };
}
function completedShutdown(scenario) {
  const state = solution(scenario);
  const inventory = inventoryFor(scenario);
  const op = advanceOperation(newOperation(buildPlan(inventory, state.states, 'solution', '', 'off'), inventory, scenario, 1000), inventory, 100000);
  return { ...state, states: applyOperationStates(state.states, op), operations: [op] };
}
test('LAB routes round-trip all shared sections and keep Overview LAB-only', () => {
  for (const section of Object.keys(onPremLabels)) {
    const path = '/on-prem-lab/' + section;
    assert.equal(routePath(parseRoute(path)), path);
    if (section !== 'overview') assert.equal(routePath(parseRoute('/on-prem/' + section)), '/on-prem/' + section);
  }
  assert.equal(parseRoute('/on-prem/overview'), null);
  assert.equal(parseRoute('/cloud/overview'), null);
  assert.equal(parseRoute('/on-prem-lab/no-such-page'), null);
  assert.equal(parseRoute('/on-prem-lab').section, 'certificates');
  assert.equal(routePath(switchModeRoute({ mode: 'cloud', section: 'employees' }, 'on-prem-lab')), '/on-prem-lab/accounts');
  const route = parseRoute('/on-prem-lab/network', '?tab=history');
  assert.equal(routePath(route), '/on-prem-lab/network?tab=history');
  assert.equal(routePath(switchModeRoute(route, 'on-prem')), '/on-prem/network?tab=history');
  assert.equal(routePath(switchModeRoute({ mode: 'on-prem-lab', section: 'overview' }, 'on-prem')), '/on-prem/certificates');
});
test('Overview aggregates every managed component and distinguishes stopped from verified readiness', () => {
  const state = solution();
  const initial = deriveOverview({ [solutionKey]: state }, '2026-11-30');
  assert.equal(initial.aggregate.on, inventoryFor(state.scenario).services.length);
  assert.equal(initial.readiness, 'not-prepared');
  const verified = completedShutdown('distributed');
  assert.equal(deriveOverview({ [solutionKey]: verified }, '2026-11-30').readiness, 'verified');
  const failedChecks = completedShutdown('verification');
  const before = structuredClone(failedChecks);
  const overview = deriveOverview({ [solutionKey]: failedChecks }, '2026-11-30');
  assert.equal(overview.aggregate.state, 'stopped');
  assert.equal(overview.readiness, 'incomplete');
  assert.deepEqual(failedChecks, before);
  const resumed = { ...verified, states: { ...verified.states, [Object.keys(verified.states)[0]]: 'on' } };
  assert.notEqual(deriveOverview({ [solutionKey]: resumed }, '2026-11-30').readiness, 'verified');
});
test('Partial and unavailable operations surface actual failures without claiming readiness', () => {
  for (const scenario of ['partial', 'failed', 'unavailable']) {
    const state = completedShutdown(scenario);
    const overview = deriveOverview({ [solutionKey]: state }, '2026-11-30');
    assert.notEqual(overview.readiness, 'verified');
    assert(overview.attention.length > 0);
    assert(overview.attention.every(item => item.section === 'solution'));
  }
  const noData = deriveOverview({}, '2026-11-30');
  assert.equal(noData.aggregate, undefined);
  assert.equal(noData.registry, undefined);
  assert.equal(noData.licenses.length, 0);
});
test('Real feature history is merged, deduplicated and sorted by Moscow record time', () => {
  const record = (id, date, status = 'success') => ({ id, date, started: 0, summary: id, status, nodes: ['a'], results: {}, rows: [] });
  const pending = record('NET-1', '01.09.2026, 10:00', 'running'); pending.started = Date.parse('2026-11-30T10:00:00+03:00');
  const overview = deriveOverview({
    'mts-link-on-prem-network-v1': { history: [record('NET-1', '01.09.2026, 10:00')], operation: pending },
    'mts-link-on-prem-certificates-v1': { history: [record('TLS-1', '30.10.2026, 23:00')], operation: null },
  }, '2026-11-30');
  assert.deepEqual(overview.operations.map(op => op.id), ['NET-1', 'TLS-1']);
  assert.equal(overview.operations[0].status, 'running');
  assert.equal(recordTime('30.11.2026, 00:01'), Date.parse('2026-11-30T00:01:00+03:00'));
});
test('License deadlines use only known dates and certificate validity is never inferred', () => {
  assert.equal(licenseDateState('30.11.2026', '2026-11-30'), 'expiring');
  assert.equal(licenseDateState('29.11.2026', '2026-11-30'), 'expired');
  assert.equal(licenseDateState('30.11.2027', '2026-11-30'), 'dated');
  assert.equal(licenseDateState('', '2026-11-30'), 'unknown');
  const registry = createServerRegistry();
  const overview = deriveOverview({ 'mts-link-on-prem-servers-v1': registry }, '2026-11-30');
  assert.equal(overview.registry, registry);
  assert.equal(overview.aggregate, undefined);
  assert.equal(overview.certificates, undefined);
  assert.equal(overview.attention.length, 0);
});
test('Unavailable installed products point to their own existing administration pages', () => {
  const overview = deriveOverview({ 'mts-link-on-prem-product-installation-v1': { scenario: 'storage-outage' } }, '2026-11-30');
  assert.equal(overview.attention.find(item => item.id === 'product-documents').section, 'documents-access');
  assert.equal(overview.attention.find(item => item.id === 'product-drive').section, 'drive-employees');
});

test('dashboard distinguishes confirmed administration availability, failed checks and unknown states', async () => {
 const { dashboardModel } = await import('../src/on-prem/lab/dashboard-model.ts');
 const state=solution();
 const snapshots={ [solutionKey]:state, 'mts-link-on-prem-product-installation-v1':{scenario:'full'} };
 let dashboard=dashboardModel(snapshots,'2026-12-01');
 assert.equal(dashboard.tiles.length,10);
 assert.equal(dashboard.tiles.find(tile=>tile.id==='meet').severity,'default');
 assert.equal(dashboard.tiles.find(tile=>tile.id==='boards').severity,'success');
 dashboard=dashboardModel({...snapshots,'mts-link-on-prem-product-installation-v1':{scenario:'mail-outage'}},'2026-12-01');
 assert.equal(dashboard.tiles.find(tile=>tile.id==='mail').severity,'error');
 assert.equal(dashboard.severity,'warning');
 for(const scenario of ['partial','failed','unavailable','verification']) {
   dashboard=dashboardModel({...snapshots,[solutionKey]:completedShutdown(scenario)},'2026-12-01');
   assert.notEqual(dashboard.severity,'success');
   assert(dashboard.issues.length>0);
 }
 const unknown={...state,states:Object.fromEntries(Object.keys(state.states).map(id=>[id,'unknown']))};
 dashboard=dashboardModel({...snapshots,[solutionKey]:unknown},'2026-12-01');
 assert.equal(dashboard.severity,'default');
 assert.equal(dashboard.tiles.find(tile=>tile.id==='meet').severity,'default');
 dashboard=dashboardModel({...snapshots,[solutionKey]:completedShutdown('distributed')},'2026-12-01');
 assert.equal(dashboard.readiness,'verified');
 assert.equal(dashboard.title,'Решение остановлено');
});
