import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute, routePath } from '../src/app/routes.ts';
import { onPremNavigation } from '../src/on-prem/navigation.ts';
import { applyFeature, demoFeatures, featureError, featureKey, featureSeed, featureValue, finishMedia, mediaError, mediaNodes, mediaSeed, startMedia, supportedProfiles, validExternalIp } from '../src/on-prem/meetings-model.ts';

test('Meetings has exactly two routed children; Cloud routing remains valid', () => {
  const group = onPremNavigation.flatMap(section => section.items).find(item => item.id === 'meetings');
  assert.deepEqual(group.children.map(child => child.label), ['ВКС и медиа', 'Управление функциональностью']);
  for (const child of group.children) {
    assert.deepEqual(parseRoute(routePath({ mode: 'on-prem', section: child.section })), { mode: 'on-prem', section: child.section });
  }
  assert.deepEqual(parseRoute('/cloud/employees'), { mode: 'cloud', section: 'employees' });
});
test('quality no-op and unsupported profiles reject without mutation', () => {
  const s = mediaSeed();
  assert.match(mediaError(s, s.confirmed, 'quality'), /не изменились/);
  assert.equal(startMedia(s, s.confirmed, 'quality'), s);
  assert.equal(startMedia(s, { ...s.confirmed, quality: '1080p' }, 'quality'), s);
  assert.deepEqual(supportedProfiles('reduced'), ['180p', '270p', '360p']);
});
test('quality commits only after successful node checks, retaining previous confirmed profile', () => {
  const s = mediaSeed(); const target = { ...s.confirmed, quality: '720p' };
  const running = startMedia(s, target, 'quality', 1000);
  assert.equal(running.confirmed.quality, '360p');
  assert.equal(finishMedia(running, 2000), running);
  const done = finishMedia(running, 4000);
  assert.equal(done.confirmed.quality, '720p');
  assert.equal(done.previousConfirmed.quality, '360p');
  assert(mediaNodes.every(id => done.operations[0].results[id] === 'success'));
  assert.equal(startMedia(running, target, 'quality'), running);
  assert.equal(finishMedia(done, 5000), done);
});
test('IPv4 validation, dual capability and duplicate rejection preserve settings', () => {
  for (const value of ['1.2.3', '256.2.3.4', '1.2.3.4:1030', '01.2.3.4', 'host.test', '1.2.3.4/24', '::1']) assert.equal(validExternalIp(value), false, value);
  assert(validExternalIp('198.51.100.8'));
  const single = mediaSeed(); const dual = mediaSeed('dual');
  const target = { ...dual.confirmed, ips: ['192.0.2.20', '198.51.100.9'] };
  assert.equal(startMedia(single, target, 'ips'), single);
  assert.equal(startMedia(dual, { ...target, ips: ['192.0.2.20', '192.0.2.20'] }, 'ips'), dual);
  const done = finishMedia(startMedia(dual, target, 'ips', 1000), 4000);
  assert.deepEqual(done.confirmed.ips, target.ips);
  const outcomeChanged = { ...done, scenario: 'success' };
  assert.equal(mediaError(outcomeChanged, { ...done.confirmed, quality: '540p' }, 'quality'), '');
});
test('partial and unavailable nodes cannot claim success; supported restore recovers confirmed state', () => {
  for (const scenario of ['partial', 'unavailable']) {
    const initial = mediaSeed(scenario);
    const target = { ...initial.confirmed, quality: '540p' };
    const done = finishMedia(startMedia(initial, target, 'quality', 1000), 4000);
    assert.equal(done.operations[0].status, 'partial');
    assert.equal(done.confirmed.quality, '360p');
    assert.equal(done.nodes[mediaNodes[0]].quality, '540p');
    assert.equal(done.nodes[mediaNodes[1]].quality, '360p');
    assert.equal(startMedia(done, target, 'quality'), done);
    const recovered = { ...done, scenario: 'success' };
    const restored = finishMedia(startMedia(recovered, recovered.confirmed, 'restore', 5000), 8000);
    assert.equal(restored.operations[0].status, 'success');
    assert(mediaNodes.every(id => restored.nodes[id].quality === '360p'));
  }
});
test('unknown features, missing catalogue, invalid users, scopes and no-op commands reject', () => {
  const empty = featureSeed();
  const command = { feature: demoFeatures[0].id, scope: 'organization', user: '', enabled: true };
  assert.equal(applyFeature(empty, command), empty);
  const s = { ...empty, scenario: 'demo' };
  for (const c of [{ ...command, feature: 'useSipCalls' }, { ...command, scope: 'user', user: 'demo-user-01' }, { ...command, feature: 'demo-meetings-b', scope: 'user', user: 'missing-user' }, { ...command, enabled: false }]) {
    assert(featureError(s, c)); assert.equal(applyFeature(s, c), s);
  }
});
test('feature changes target one scope only, create Meetings-only history and are idempotent', () => {
  const s = { ...featureSeed(), scenario: 'demo' };
  const c = { feature: 'demo-meetings-b', scope: 'organization', user: '', enabled: true };
  const org = applyFeature(s, c);
  const user = { ...c, scope: 'user', user: 'demo-user-01', enabled: false };
  const done = applyFeature(org, user);
  assert.equal(featureValue(done, c), true);
  assert.equal(featureValue(done, user), false);
  assert.equal(featureValue(done, { ...user, user: 'demo-user-02' }), true);
  assert.equal(applyFeature(done, user), done);
  assert.equal(done.history.length, 2);
  assert(done.history.every(item => demoFeatures.some(feature => feature.id === item.feature)));
  assert.equal(done.values[featureKey(c)], true);
});
test('failed feature application retains state and reports actual unchanged result', () => {
  const s = { ...featureSeed(), scenario: 'failure' };
  const c = { feature: 'demo-meetings-a', scope: 'organization', user: '', enabled: true };
  const result = applyFeature(s, c);
  assert.deepEqual(result.values, s.values);
  assert.equal(result.history[0].actual, false);
  assert.equal(result.history[0].result, 'error');
});

test('persisted media operation resumes with captured outcome and unrelated settings preserved', () => {
  const initial = mediaSeed();
  const ipTarget = { ...initial.confirmed, ips: ['198.51.100.90'] };
  const changed = finishMedia(startMedia(initial, ipTarget, 'ips', 1000), 4000);
  const profileTarget = { ...changed.confirmed, quality: '540p' };
  const pending = startMedia(changed, profileTarget, 'quality', 5000);
  const reloaded = JSON.parse(JSON.stringify({ ...pending, scenario: 'partial' }));
  const done = finishMedia(reloaded, 8000);
  assert.equal(done.operations[0].status, 'success');
  assert.deepEqual(done.confirmed.ips, ipTarget.ips);
  assert.equal(startMedia(done, { ...done.confirmed, ips: ['192.0.2.80'], quality: '360p' }, 'quality'), done);
  const rollbackTarget = { ...done.confirmed, quality: done.previousConfirmed.quality };
  const restored = finishMedia(startMedia({ ...done, scenario: 'success' }, rollbackTarget, 'quality', 9000), 12000);
  assert.equal(restored.confirmed.quality, '360p');
  assert.deepEqual(restored.confirmed.ips, ipTarget.ips);
});
