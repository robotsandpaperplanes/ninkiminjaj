import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute, routePath, rememberedRoute, switchModeRoute } from '../src/app/routes.ts';

test('Cloud Products is a remembered catalog route with server-only product pages', () => {
  const products = { mode: 'cloud', section: 'products' };
  assert.deepEqual(parseRoute(routePath(products)), products);
  for (const pathname of ['/cloud/products/chats', '/cloud/chats-settings', '/on-prem/products', '/on-prem-lab/products']) {
    assert.equal(parseRoute(pathname), null);
  }
  for (const mode of ['on-prem', 'on-prem-lab']) {
    assert.deepEqual(parseRoute(`/${mode}/chats-settings`), { mode, section: 'chats-settings' });
  }
  globalThis.localStorage = { getItem: key => key === 'mts-link-admin-active-section' ? 'products' : null };
  try {
    assert.deepEqual(parseRoute('/cloud'), products);
    const lab = switchModeRoute(products, 'on-prem-lab');
    assert.deepEqual(lab, { mode: 'on-prem-lab', section: 'certificates' });
    assert.deepEqual(switchModeRoute(lab, 'cloud'), products);
  } finally { delete globalThis.localStorage; }
});

test('Teams and chat moderation are separate Cloud-only destinations', () => {
  for (const section of ['teams', 'chats-moderation']) {
    const route = { mode: 'cloud', section };
    const path = `/cloud/${section}`;
    assert.equal(routePath(route), path);
    assert.deepEqual(parseRoute(path), route);
    assert.equal(parseRoute(`${path}/unknown`), null);
    assert.equal(parseRoute(`/on-prem/${section}`), null);
    assert.equal(parseRoute(`/on-prem-lab/${section}`), null);
    globalThis.localStorage = { getItem: key => key === 'mts-link-admin-active-section' ? section : null };
    try { assert.deepEqual(rememberedRoute('cloud'), route); }
    finally { delete globalThis.localStorage; }
  }
});

test('legacy URLs and remembered Cloud versions keep their destinations', () => {
  globalThis.localStorage = { getItem: key => key === 'mts-link-groups-active-version' ? '3' : null };
  try {
    assert.deepEqual(parseRoute('/', '', '#employees'), { mode: 'cloud', section: 'employees' });
    assert.deepEqual(parseRoute('/', '', '#api'), { mode: 'cloud', section: 'api' });
    assert.deepEqual(parseRoute('/cloud'), { mode: 'cloud', section: 'roles' });
    assert.deepEqual(parseRoute('/on-prem'), { mode: 'on-prem', section: 'certificates' });
    assert.deepEqual(parseRoute('/cloud/groups'), { mode: 'cloud', section: 'groups' });
    assert.deepEqual(parseRoute('/cloud/organization'), { mode: 'cloud', section: 'organization' });
  } finally { delete globalThis.localStorage; }
});

test('route roundtrips preserve entity IDs and network tabs without mixing modes', () => {
  const employee = { mode: 'cloud', section: 'employees', id: 'employee/007' };
  assert.deepEqual(parseRoute(routePath(employee)), employee);
  const audit = { mode: 'cloud', section: 'audit', actorId: 'actor/1+2' };
  const auditUrl = new URL(routePath(audit), 'https://example.test');
  assert.deepEqual(parseRoute(auditUrl.pathname, auditUrl.search), audit);
  assert.deepEqual(parseRoute('/cloud/employees/employee-001', '?actor=someone'), { mode: 'cloud', section: 'employees', id: 'employee-001' });
  assert.equal(parseRoute('/on-prem/accounts/employee-001'), null);
  assert.equal(parseRoute('/on-prem-lab/accounts/employee-001'), null);
  for (const route of [
    { mode: 'cloud', section: 'roles', id: 'role / Кириллица' },
    { mode: 'cloud', section: 'multi-groups', id: 'everyone' },
    ...['permissions', 'settings', 'products'].map(groupTab => ({ mode: 'cloud', section: 'multi-groups', id: 'multi-system-everyone', groupTab })),
    { mode: 'cloud', section: 'security' },
    { mode: 'cloud', section: 'organization' },
    { mode: 'cloud', section: 'federations' },
    { mode: 'on-prem', section: 'network', tab: 'fqdn' },
    { mode: 'on-prem', section: 'network', tab: 'history' },
    { mode: 'on-prem', section: 'license' },
    ...['accounts', 'security', 'servers', 'smtp'].map(section => ({ mode: 'on-prem', section })),
  ]) {
    const url = new URL(routePath(route), 'http://localhost');
    assert.deepEqual(parseRoute(url.pathname, url.search), route);
  }
  assert.equal(parseRoute('/cloud/certificates'), null);
  assert.equal(parseRoute('/on-prem/employees'), null);
  assert.equal(parseRoute('/on-prem/organization'), null);
  assert.equal(parseRoute('/on-prem/federations'), null);
  assert.equal(parseRoute('/cloud/federations/entity'), null);
  assert.equal(parseRoute('/cloud/organization/entity'), null);
  assert.equal(parseRoute('/cloud/roles/%broken'), null);
  assert.equal(parseRoute('/cloud/api/key-id'), null);
  assert.equal(parseRoute('/cloud/security/entity'), null);
  assert.deepEqual(parseRoute('/cloud/multi-groups', '?tab=settings'), { mode: 'cloud', section: 'multi-groups' });
  assert.deepEqual(parseRoute('/cloud/multi-groups/multi-system-everyone', '?tab=members'), { mode: 'cloud', section: 'multi-groups', id: 'multi-system-everyone' });
  assert.equal(parseRoute('/on-prem/network/unrecognized'), null);
  assert.deepEqual(parseRoute('/on-prem/network', '?tab=invalid'), { mode: 'on-prem', section: 'network', tab: 'ip' });
});

test('remembered destinations are mode-scoped and tolerate unavailable storage', () => {
  globalThis.localStorage = { getItem: key => key === 'mts-link-admin-last-on-prem' ? '/cloud/roles' : key === 'mts-link-admin-last-cloud' ? '/cloud/organization' : null };
  assert.deepEqual(rememberedRoute('on-prem'), { mode: 'on-prem', section: 'certificates' });
  assert.deepEqual(rememberedRoute('cloud'), { mode: 'cloud', section: 'organization' });
  globalThis.localStorage = { getItem: () => { throw new Error('blocked'); } };
  try {
    assert.deepEqual(rememberedRoute('cloud'), { mode: 'cloud', section: 'groups' });
    assert.deepEqual(rememberedRoute('on-prem'), { mode: 'on-prem', section: 'certificates' });
  } finally { delete globalThis.localStorage; }
});

test('resource links target existing detail interfaces and stay scoped to their modes', () => {
  for (const [mode, section, resourceId] of [
    ['cloud', 'devices', 'device-1'],
    ['cloud', 'integrations', 'Moodle (Открытые технологии)'],
    ['on-prem-lab', 'accounts', 'employee-001'],
    ['on-prem-lab', 'drive-shared', 'Демо-команда'],
    ['on-prem-lab', 'documents-templates', 'Демо-таблица'],
  ]) {
    const route = { mode, section, resourceId };
    const url = new URL(routePath(route), 'https://example.test');
    assert.deepEqual(parseRoute(url.pathname, url.search), route);
  }
  const labAccount = { mode: 'on-prem-lab', section: 'accounts', resourceId: 'employee-001' };
  assert.equal(routePath(switchModeRoute(labAccount, 'on-prem')), '/on-prem/accounts');
  assert.deepEqual(parseRoute('/on-prem/accounts', '?resource=employee-001'), { mode: 'on-prem', section: 'accounts' });
  assert.deepEqual(parseRoute('/cloud/roles', '?resource=employee-001'), { mode: 'cloud', section: 'roles' });
});


test('design-system route is development-only and preserves its product origin', () => {
  assert.equal(parseRoute('/design-system'), null);
  assert.equal(parseRoute('/design-system', '', '', false), null);
  for (const origin of [
    { mode: 'cloud', section: 'multi-groups', id: 'multi-system-everyone', groupTab: 'settings' },
    { mode: 'on-prem', section: 'network', tab: 'fqdn' },
  ]) {
    const preview = { ...origin, page: 'design-system' };
    assert.equal(routePath(preview), '/design-system');
    assert.deepEqual(parseRoute('/design-system', '', '', true, origin), preview);
    assert.equal(routePath({ ...preview, page: undefined }), routePath(origin));
  }
  assert.equal(parseRoute('/design-system/components', '', '', true), null);
  globalThis.localStorage = { getItem: () => '/design-system' };
  try { assert.equal(rememberedRoute('cloud').page, undefined); }
  finally { delete globalThis.localStorage; }
});

test('Components is an independent page and round-trips the originating mode route', () => {
  for (const origin of [
    { mode: 'cloud', section: 'multi-groups', id: 'group-one', groupTab: 'settings' },
    { mode: 'on-prem', section: 'network', tab: 'fqdn' },
    { mode: 'on-prem-lab', section: 'accounts', resourceId: 'demo-account' },
  ]) {
    const components = { ...origin, page: 'components' };
    assert.equal(routePath(components), '/components');
    assert.deepEqual(parseRoute('/components/', '', '', false, origin), components);
    assert.equal(routePath({ ...components, page: undefined }), routePath(origin));
    globalThis.localStorage = { getItem: () => '/components' };
    try { assert.equal(rememberedRoute(origin.mode).page, undefined); }
    finally { delete globalThis.localStorage; }
  }
  assert.equal(parseRoute('/components/unknown'), null);
});
