import test from 'node:test';
import assert from 'node:assert/strict';
import { applyFeature, demoFeatures, featureError, featureSeed, featureValue, restoreChats } from '../src/on-prem/chats-model.ts';
import { applyFeature as applyMeetings, featureSeed as meetingsSeed } from '../src/on-prem/meetings-model.ts';
import { featureKey, featureRecordStatus } from '../src/on-prem/product-features-model.ts';
import { parseRoute, routePath } from '../src/app/routes.ts';
import { onPremNavigation } from '../src/on-prem/navigation.ts';

const command = { feature: 'demo-chats-b', scope: 'organization', user: '', enabled: true };
const seed = (scenario = 'demo') => ({ ...featureSeed(), scenario });

test('Chats navigation retains its settings destination and resolves directly', () => {
  const chats = onPremNavigation.flatMap(group => group.items).find(item => item.id === 'chats');
  assert.deepEqual(chats.children, [{ id: 'chats-settings', label: 'Управление функциональностью', section: 'chats-settings' }]);
  const route = { mode: 'on-prem', section: 'chats-settings' };
  assert.equal(routePath(route), '/on-prem/chats-settings');
  assert.deepEqual(parseRoute(routePath(route)), route);
});

test('unconfigured catalogue and invalid feature, scope, target or action never mutate state', () => {
  const initial = featureSeed();
  assert.equal(applyFeature(initial, command), initial);
  const state = seed();
  for (const invalid of [
    { ...command, feature: 'meetingToChatCall' }, { ...command, feature: 'autoBroadcatingOnCalls' },
    { ...command, feature: 'demo-meetings-b' }, { ...command, feature: '' },
    { ...command, scope: 'all' }, { ...command, scope: 'user', user: '' },
    { ...command, scope: 'user', user: 'missing' }, { ...command, scope: 'user', user: 'user01@example.test' },
    { ...command, feature: 'demo-chats-a', scope: 'user', user: 'demo-user-01' },
    { ...command, user: 'demo-user-01' }, { ...command, enabled: undefined },
    { ...command, enabled: 'true' }, { ...command, enabled: null },
  ]) {
    assert(featureError(state, invalid), JSON.stringify(invalid));
    assert.equal(applyFeature(state, invalid), state);
  }
});

test('organization and user enable/disable preserve unrelated scopes and product state', () => {
  const meetings = applyMeetings({ ...meetingsSeed(), scenario: 'demo' }, { ...command, feature: 'demo-meetings-b' });
  const baseline = structuredClone(meetings);
  const organization = applyFeature(seed(), command);
  const userOff = { ...command, scope: 'user', user: 'demo-user-01', enabled: false };
  const user = applyFeature(organization, userOff);
  assert.equal(featureValue(user, command), true);
  assert.equal(featureValue(user, userOff), false);
  assert.equal(featureValue(user, { ...userOff, user: 'demo-user-02' }), true);
  assert.equal(applyFeature(user, userOff), user);
  const userOn = applyFeature(user, { ...userOff, enabled: true });
  const off = applyFeature(userOn, { ...command, enabled: false });
  assert.equal(featureValue(off, command), false);
  assert.equal(featureValue(off, userOff), true);
  assert.equal(off.history.length, 4);
  assert.deepEqual(meetings, baseline);
  assert(off.history.every(record => demoFeatures.some(item => item.id === record.feature)));
  assert.equal(off.values[featureKey(userOff)], true);
});

test('no-op commands leave history and explicit overrides unchanged', () => {
  const state = seed();
  assert.equal(applyFeature(state, { ...command, enabled: false }), state);
  const done = applyFeature(state, command);
  assert.equal(applyFeature(done, command), done);
  assert.equal(applyFeature(done, { ...command, scope: 'user', user: 'demo-user-01' }), done);
  assert.equal(done.history.length, 1);
});

test('failed attempts retain actual state and do not supersede current successful records', () => {
  const on = applyFeature(seed(), command, 1000);
  const failed = applyFeature({ ...on, scenario: 'failure' }, { ...command, enabled: false }, 2000);
  assert.deepEqual(failed.values, on.values);
  assert.equal(failed.history[0].actual, true);
  assert.equal(failed.history[0].result, 'error');
  assert.equal(featureRecordStatus(failed, failed.history[0]), 'Не применена');
  assert.equal(featureRecordStatus(failed, failed.history[1]), 'Актуальная');
  const off = applyFeature({ ...failed, scenario: 'demo' }, { ...command, enabled: false }, 3000);
  assert.equal(off.history[0].actual, false);
  assert.equal(featureRecordStatus(off, off.history[0]), 'Актуальная');
  assert.equal(featureRecordStatus(off, off.history[2]), 'Архивная');
  assert.notEqual(off.history[0].id, off.history[2].id);
});

test('saved Chats working copy round-trips and excludes foreign or malformed entries', () => {
  const state = applyFeature(seed(), command);
  assert.deepEqual(restoreChats(JSON.parse(JSON.stringify(state))), state);
  const bad = { ...state, values: { ...state.values, 'demo-meetings-b|organization|': true, 'demo-chats-a|user|demo-user-01': true, 'demo-chats-b|organization|': 'true' }, history: [...state.history, { ...state.history[0], feature: 'demo-meetings-b' }] };
  const restored = restoreChats(bad);
  assert.deepEqual(restored.values, {});
  assert.deepEqual(restored.history, state.history);
  assert.deepEqual(restoreChats({ version: 1, scenario: 'bad' }), featureSeed());
});
