import test from 'node:test';
import assert from 'node:assert/strict';
import { brandingErrors, brandingKey, brandingSeed, isBrandingState, newTemplate, reminderPreview } from '../src/shared/branding/model.ts';
import { counterError, deviceErrors, devicesSeed, endpointErrors, endpointSeed, eventTotals, isDevices, paidEventRows } from '../src/cloud/remaining-model.ts';
import { parseRoute, remainingCloudLabels, routePath } from '../src/app/routes.ts';

test('Branding seeds, working copies and storage keys remain isolated across environments', () => {
  const cloud = brandingSeed();
  const server = brandingSeed();
  cloud.templates[0].name = 'Cloud edit';
  cloud.templates[0].agreements.push({ id: 'agreement-1', text: 'Synthetic agreement', required: true });
  assert.equal(server.templates[0].name, 'Демоорганизация');
  assert.equal(server.templates[0].agreements.length, 0);
  assert.notEqual(brandingKey('cloud'), brandingKey('on-prem'));
  assert(isBrandingState(cloud));
  assert(!isBrandingState({ ...cloud, defaultId: 'missing' }));
  assert(!isBrandingState({ ...cloud, templates: [cloud.templates[0], cloud.templates[0]] }));
  assert(!isBrandingState({ ...cloud, templates: [{ ...cloud.templates[0], agreements: [null] }] }));
  assert(!JSON.stringify(cloud).includes('password'));
});

test('Branding validates the 32-character name and only enabled dependent fields', () => {
  const template = newTemplate('new', 'А'.repeat(32));
  assert.deepEqual(brandingErrors(template), {});
  assert(brandingErrors({ ...template, name: 'А'.repeat(33) }).name);
  assert(brandingErrors({ ...template, name: '   ' }).name);
  assert(brandingErrors({ ...template, color: 'red' }).color);
  assert(brandingErrors({ ...template, questions: true }).questionEmail);
  assert(brandingErrors({ ...template, redirect: 'javascript:alert(1)' }).redirect);
  assert(brandingErrors({ ...template, smtpEnabled: true, smtpPort: '0' }).smtpPort);
  assert(brandingErrors({ ...template, smtpEnabled: true, smtpPort: '65536' }).smtpPort);
  assert(brandingErrors({ ...template, htmlEnabled: true, html: '' }).html);
  const enabled = { ...template, smtpEnabled: true, smtpPort: '465', smtpEmail: 'mail@example.test', smtpLogin: 'demo', smtpSender: 'Demo', smtpHost: 'smtp.example.test' };
  assert.deepEqual(brandingErrors(enabled), {});
  assert(!reminderPreview(template).includes('{{name}}'));
});

test('SIP directory validates edits without conflicting with the same record', () => {
  const devices = devicesSeed();
  assert(isDevices(devices));
  assert.deepEqual(deviceErrors(devices[0], devices), { name: '', uri: '' });
  assert(deviceErrors({ ...devices[1], name: devices[0].name }, devices).name);
  assert(deviceErrors({ ...devices[0], uri: 'https://devices.example' }, devices).uri);
  assert(deviceErrors({ ...devices[0], uri: 'sip:room@devices.example:65536' }, devices).uri);
  assert(deviceErrors({ ...devices[0], uri: 'sip:room@devices.example:65536 ' }, devices).uri);
  assert(!isDevices([...devices, devices[0]]));
});

test('Local endpoint configuration requires a usable host and port only when enabled', () => {
  const disabled = endpointSeed();
  assert.deepEqual(endpointErrors(disabled), { address: '', port: '' });
  assert(endpointErrors({ ...disabled, enabled: true }).address);
  assert(endpointErrors({ ...disabled, enabled: true, port: '0' }).port);
  assert(endpointErrors({ ...disabled, enabled: true, port: '1e3' }).port);
  assert.deepEqual(endpointErrors({ ...disabled, enabled: true, address: 'siem.example', port: '6514' }), { address: '', port: '' });
});

test('Analytics prevents duplicate IDs and paid-event totals follow the selected rows', () => {
  assert(counterError('   ', []));
  assert(counterError('102315', ['102315']));
  assert.equal(counterError('102315', ['102315'], '102315'), '');
  assert.deepEqual(eventTotals(paidEventRows.filter(row => row.month === '2026-09')), { paid: 3, revenue: 4000, commission: 320, payout: 3680 });
  assert.deepEqual(eventTotals([]), { paid: 0, revenue: 0, commission: 0, payout: 0 });
});

test('Every existing sidebar destination has exactly one explicit route', () => {
  for (const section of Object.keys(remainingCloudLabels)) {
    const path = '/cloud/' + section;
    assert.deepEqual(parseRoute(path), { mode: 'cloud', section });
    assert.equal(routePath(parseRoute(path)), path);
    assert.equal(parseRoute(path + '/unexpected'), null);
  }
  assert.deepEqual(parseRoute('/on-prem/branding'), { mode: 'on-prem', section: 'branding' });
  assert.equal(parseRoute('/on-prem/branding/child'), null);
});
