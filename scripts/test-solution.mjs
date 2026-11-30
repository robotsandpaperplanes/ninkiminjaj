import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute, routePath } from '../src/app/routes.ts';
import { advanceOperation, applyOperationStates, buildPlan, currentSnapshotReady, initialServiceStates, inventoryFor, newOperation, snapshotReady, solutionAggregate } from '../src/on-prem/solution-model.ts';

test('solution route uses the existing On-Prem shell path', () => {
  const route = { mode: 'on-prem', section: 'solution' };
  assert.equal(routePath(route), '/on-prem/solution');
  assert.deepEqual(parseRoute('/on-prem/solution'), route);
});

test('reduced inventory contains only installed products and their managed dependencies', () => {
  const inventory = inventoryFor('reduced');
  assert.deepEqual(inventory.products.map(product => product.id), ['meet', 'platform', 'disk', 'mail']);
  for (const service of inventory.services) for (const id of service.dependsOn) assert(inventory.services.some(item => item.id === id), `${service.id} -> ${id}`);
  const aio = inventoryFor('aio');
  assert.deepEqual(aio.nodes.map(node => node.id), ['all-in-one-01']);
  assert(inventoryFor('distributed').nodes.length > 3);
  assert(inventoryFor('distributed').nodes.some(node => node.id === 'infra-01'));
  assert(inventoryFor('dedicated').nodes.some(node => node.id === 'database-01'));
});

test('shared product and dedicated DB stops are blocked before execution', () => {
  const inventory = inventoryFor('shared');
  const states = initialServiceStates(inventory, 'shared');
  assert.match(buildPlan(inventory, states, 'product', 'chat', 'off').blockers.join(' '), /Платформа/);
  assert.match(buildPlan(inventory, states, 'vm', 'database-01', 'off').blockers.join(' '), /требуется работающему сервису/);
  assert.equal(buildPlan(inventory, states, 'solution', '', 'off').blockers.length, 0);
});

test('shutdown orders dependents before infrastructure and readiness needs every check', () => {
  const inventory = inventoryFor('distributed');
  const states = initialServiceStates(inventory, 'distributed');
  const plan = buildPlan(inventory, states, 'solution', '', 'off');
  const op = newOperation(plan, inventory, 'distributed', 1000);
  assert(op.serviceIds.indexOf('meet-web') < op.serviceIds.indexOf('db'));
  assert(op.serviceIds.indexOf('mail') < op.serviceIds.indexOf('broker'));
  const done = advanceOperation(op, inventory, 1000 + op.serviceIds.length * 800 + 600);
  assert.equal(done.status, 'success');
  assert(snapshotReady(done, inventory));
  assert(done.checks.some(check => check.id === 'consistency:storage'));
  assert(Object.values(applyOperationStates(states, done)).every(value => value === 'off'));
});

test('partial failure and unavailable VM never claim snapshot readiness', () => {
  for (const scenario of ['partial', 'unavailable']) {
    const inventory = inventoryFor(scenario);
    const states = initialServiceStates(inventory, scenario);
    const plan = buildPlan(inventory, states, 'solution', '', 'off');
    assert.equal(plan.blockers.length, 0);
    const op = newOperation(plan, inventory, scenario, 1000);
    const done = advanceOperation(op, inventory, 1000 + op.serviceIds.length * 800 + 600);
    assert.equal(done.status, 'partial');
    assert.equal(snapshotReady(done, inventory), false);
    assert(done.checks.some(check => check.status !== 'success'));
    assert(Object.values(done.results).includes(scenario === 'partial' ? 'error' : 'unavailable'));
  }
});

test('complete failure stays failed and marks service states unknown', () => {
  const inventory = inventoryFor('failed');
  const states = initialServiceStates(inventory, 'failed');
  const op = newOperation(buildPlan(inventory, states, 'solution', '', 'off'), inventory, 'failed', 1000);
  const done = advanceOperation(op, inventory, 1000 + op.serviceIds.length * 800 + 600);
  assert.equal(done.status, 'failed');
  assert.equal(snapshotReady(done, inventory), false);
  assert(Object.values(applyOperationStates(states, done)).every(value => value === 'unknown'));
});

test('startup requires readiness checks and an existing operation resumes by ID', () => {
  const inventory = inventoryFor('recovery');
  const states = initialServiceStates(inventory, 'recovery');
  const plan = buildPlan(inventory, states, 'solution', '', 'on');
  const op = newOperation(plan, inventory, 'recovery', 1000);
  const persisted = structuredClone(advanceOperation(op, inventory, 1900));
  assert.equal(persisted.id, op.id);
  assert.equal(persisted.status, 'running');
  const done = advanceOperation(persisted, inventory, 1000 + op.serviceIds.length * 800 + 600);
  assert.equal(done.id, op.id);
  assert.equal(done.status, 'success');
  assert(done.checks.every(check => check.label.includes('готовность к обслуживанию')));
  assert(Object.values(applyOperationStates(states, done)).every(value => value === 'on'));
});

test('overview follows component state and keeps operations transitional', () => {
  const inventory = inventoryFor('distributed');
  const initial = initialServiceStates(inventory, 'distributed');
  assert.equal(solutionAggregate(inventory, initial, null).state, 'operating');
  const op = newOperation(buildPlan(inventory, initial, 'solution', '', 'off'), inventory, 'distributed', 1000);
  assert.equal(solutionAggregate(inventory, initial, op).state, 'running');
  const done = advanceOperation(op, inventory, 1000 + op.serviceIds.length * 800 + 600);
  const stopped = applyOperationStates(initial, done);
  assert.equal(solutionAggregate(inventory, stopped, done).state, 'stopped');
  assert.equal(currentSnapshotReady(done, inventory, stopped), true);
  assert.equal(currentSnapshotReady(done, inventory, initial), false);
  assert.equal(currentSnapshotReady({ ...done, checks: done.checks.filter(check => check.id !== 'consistency:db') }, inventory, stopped), false);
  assert.equal(currentSnapshotReady({ ...done, checks: done.checks.filter(check => check.id !== 'service:meet-web') }, inventory, stopped), false);
  const startup = newOperation(buildPlan(inventory, stopped, 'solution', '', 'on'), inventory, 'distributed', 2000);
  assert.equal(solutionAggregate(inventory, stopped, startup).state, 'running');
  assert.equal(currentSnapshotReady(startup, inventory, stopped), false);
  const restored = advanceOperation(startup, inventory, 2000 + startup.serviceIds.length * 800 + 600);
  assert.equal(solutionAggregate(inventory, applyOperationStates(stopped, restored), restored).state, 'operating');
});

test('partial, narrow, unavailable and blocked operations cannot claim whole-solution readiness', () => {
  const inventory = inventoryFor('distributed');
  const initial = initialServiceStates(inventory, 'distributed');
  const product = newOperation(buildPlan(inventory, initial, 'product', 'boards', 'off'), inventory, 'distributed', 1000);
  const productDone = advanceOperation(product, inventory, 1000 + product.serviceIds.length * 800 + 600);
  assert.equal(solutionAggregate(inventory, applyOperationStates(initial, productDone), productDone).state, 'partial');
  assert.equal(currentSnapshotReady(productDone, inventory, applyOperationStates(initial, productDone)), false);
  const blocked = { ...product, status: 'blocked' };
  assert.deepEqual(applyOperationStates(initial, blocked), initial);
  assert.equal(currentSnapshotReady(blocked, inventory, initial), false);
  for (const scenario of ['partial', 'failed', 'unavailable']) {
    const scenarioInventory = inventoryFor(scenario);
    const states = initialServiceStates(scenarioInventory, scenario);
    const op = newOperation(buildPlan(scenarioInventory, states, 'solution', '', 'off'), scenarioInventory, scenario, 1000);
    const done = advanceOperation(op, scenarioInventory, 1000 + op.serviceIds.length * 800 + 600);
    assert.equal(currentSnapshotReady(done, scenarioInventory, applyOperationStates(states, done)), false);
    assert.notEqual(solutionAggregate(scenarioInventory, applyOperationStates(states, done), done).state, 'operating');
  }
});

test('failed consistency verification leaves the solution stopped but not snapshot ready', () => {
  const inventory = inventoryFor('verification');
  const initial = initialServiceStates(inventory, 'verification');
  const op = newOperation(buildPlan(inventory, initial, 'solution', '', 'off'), inventory, 'verification', 1000);
  const done = advanceOperation(op, inventory, 1000 + op.serviceIds.length * 800 + 600);
  const states = applyOperationStates(initial, done);
  assert.equal(done.status, 'partial');
  assert(Object.values(done.results).every(result => result === 'success'));
  assert.equal(done.checks.find(check => check.id === 'consistency:db')?.status, 'error');
  assert.equal(solutionAggregate(inventory, states, done).state, 'stopped');
  assert.equal(currentSnapshotReady(done, inventory, states), false);
});
