import test from 'node:test';
import assert from 'node:assert/strict';
import { createSsoState, domainError, loadSsoState, providerErrors, SSO_STORAGE } from '../src/sso-model.ts';
import { parseRoute, rememberedRoute, routePath } from '../src/app/routes.ts';

test('SSO domains reject malformed values and duplicates after normalization', () => {
  const { domains } = createSsoState();
  for (const input of ['', '   ', 'https://company.example', 'user@company.example', '-company.example', 'company-.example', 'company..example', 'company.example/path', 'company', `${'a'.repeat(64)}.example`]) {
    assert(domainError(input, domains), input);
  }
  assert.equal(domainError('  NEW.company.example  ', domains), '');
  assert.equal(domainError(' PAPER.EXAMPLE ', domains), 'Этот домен уже добавлен');
});

test('SSO saved state retains independent switches, meeting policy and selection across tabs', () => {
  const state = createSsoState();
  state.allowSignIn = false;
  state.ssoOnlyRegistration = true;
  state.employeeIds = ['employee-001', 'employee-002'];
  state.domains = [];
  for (const tab of ['identification', 'synchronization']) for (const meetingPolicy of ['none', 'all', 'selected']) {
    const saved = { ...state, tab, meetingPolicy };
    globalThis.localStorage = { getItem: key => key === SSO_STORAGE ? JSON.stringify(saved) : null };
    assert.deepEqual(loadSsoState(), saved);
  }
  delete globalThis.localStorage;
  assert.equal(createSsoState().ssoOnlyRegistration, false);
});

test('SSO loader tolerates blocked storage, invalid data, duplicate IDs and unsupported provider', () => {
  globalThis.localStorage = { getItem: () => { throw new Error('blocked'); } };
  assert.deepEqual(loadSsoState(), createSsoState());
  const saved = createSsoState();
  saved.provider.protocol = 'unsupported';
  saved.employeeIds = ['employee-001', 'employee-001', null];
  saved.domains.push({ ...saved.domains[0] }, { id: 'bad', name: 'https://bad.example', verified: true });
  globalThis.localStorage = { getItem: () => JSON.stringify(saved) };
  const loaded = loadSsoState();
  assert.deepEqual(loaded.provider, createSsoState().provider);
  assert.deepEqual(loaded.employeeIds, ['employee-001']);
  assert.equal(loaded.domains.length, 2);
  globalThis.localStorage = { getItem: () => '{' };
  assert.deepEqual(loadSsoState(), createSsoState());
  delete globalThis.localStorage;
});

test('provider validation preserves configured secret and requires usable values', () => {
  const { provider } = createSsoState();
  assert(!Object.values(providerErrors(provider)).some(Boolean));
  assert(providerErrors({ ...provider, clientId: ' ' }).clientId);
  assert(providerErrors({ ...provider, scopes: ' ' }).scopes);
  assert(providerErrors({ ...provider, secretConfigured: false }).secret);
  assert.equal(providerErrors({ ...provider, secretConfigured: false }, 'demo_key').secret, '');
  assert(providerErrors(provider, '   ').secret);
});

test('SSO route and remembered destination remain Cloud-only', () => {
  const route = { mode: 'cloud', section: 'sso' };
  assert.equal(routePath(route), '/cloud/sso');
  assert.deepEqual(parseRoute('/cloud/sso'), route);
  assert.equal(parseRoute('/cloud/sso/entity'), null);
  assert.equal(parseRoute('/on-prem/sso'), null);
  globalThis.localStorage = { getItem: key => key === 'mts-link-admin-active-section' ? 'sso' : null };
  assert.deepEqual(rememberedRoute('cloud'), route);
  delete globalThis.localStorage;
});
