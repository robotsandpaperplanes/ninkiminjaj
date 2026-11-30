import test from 'node:test';
import assert from 'node:assert/strict';
import { addServer, createServerRegistry, restoreServerRegistry, serverError } from '../src/on-prem/servers-model.ts';
import { createSMTPConfiguration, restoreSMTPConfiguration, saveSMTPConfiguration, smtpErrors } from '../src/on-prem/smtp-model.ts';

test('server registry validates fields and host/role uniqueness without changing its source', () => {
  const before = createServerRegistry();
  const entry = { host: ' MEDIA.EXAMPLE.TEST ', role: 'RTC', status: 'UP', state: 'ACTIVE' };
  const after = addServer(before, entry);
  assert.equal(before.servers.length, 8);
  assert.equal(after.servers.length, 9);
  assert.equal(after.servers.at(-1).host, 'media.example.test');
  assert.equal(after.servers.at(-1).id, 9);
  assert.throws(() => addServer(after, entry));
  assert.doesNotThrow(() => addServer(after, { ...entry, role: 'HLS' }));
  for (const host of ['https://media.example.test', 'media.example.test:443', 'bad host', '-bad.example.test']) assert(serverError({ ...entry, host }, before.servers));
  assert(serverError({ ...entry, host: 'new.example.test', status: 'invented' }, before.servers));
  assert.deepEqual(restoreServerRegistry(after), after);
  assert.throws(() => restoreServerRegistry({ version: 1, servers: [after.servers[0], after.servers[0]] }));
});

test('SMTP validation respects switches and persistence never stores password text', () => {
  const before = createSMTPConfiguration();
  const draft = { ...before, password: 'synthetic-demo-only', port: '587', encryptionType: 'tls' };
  const saved = saveSMTPConfiguration(draft);
  assert.equal(saved.port, '587');
  assert.equal(before.port, '465');
  assert.equal(saved.passwordConfigured, true);
  assert.equal(Object.hasOwn(saved, 'password'), false);
  assert(!JSON.stringify(saved).includes(draft.password));
  assert.deepEqual(restoreSMTPConfiguration({ ...saved, password: 'unexpected-stored-secret' }), saved);
  for (const port of ['0', '65536', '1.5', '-1', 'abc']) assert(smtpErrors({ ...draft, port }).port);
  assert(smtpErrors({ ...draft, senderEmail: 'broken' }).senderEmail);
  assert(smtpErrors({ ...draft, host: 'https://smtp.example.test' }).host);
  assert(smtpErrors({ ...draft, host: 'smtp..example.test' }).host);
  assert(smtpErrors({ ...draft, username: '' }).username);
  assert(smtpErrors({ ...draft, password: '', passwordConfigured: false }).password);
  assert.deepEqual(smtpErrors({ ...draft, authentication: false, username: '', password: '', passwordConfigured: false }), {});
  assert.throws(() => restoreSMTPConfiguration({ ...saved, autoTLS: 'yes' }));
});

test('accounts reuse central identities and search/sort do not mutate the seed', async () => {
  const { findAccounts } = await import('../src/on-prem/accounts-model.ts');
  const { employeeSeed } = await import('../src/employee-data.ts');
  const before = JSON.stringify(employeeSeed);
  const descending = findAccounts('', true);
  const ascending = findAccounts('', false);
  assert.equal(descending.length, employeeSeed.length);
  assert.equal(descending[0].employee, employeeSeed[0]);
  assert(descending[0].registered > ascending[0].registered);
  assert.equal(findAccounts('  ' + employeeSeed[0].email.toUpperCase() + ' ', true)[0].employee, employeeSeed[0]);
  assert(findAccounts(employeeSeed[0].name.toUpperCase(), true).some(row => row.employee === employeeSeed[0]));
  assert.equal(findAccounts('no-matching-identity', true).length, 0);
  assert.equal(JSON.stringify(employeeSeed), before);
});
