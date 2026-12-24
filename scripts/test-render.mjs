// Static React rendering only: no browser, network listener or DOM emulation.
import { mkdtemp, readdir, readFile, writeFile, symlink, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const root = resolve(import.meta.dirname, '..');
const temporary = await mkdtemp(join(tmpdir(), 'admin-panel-render-'));
try {
  await symlink(join(root, 'node_modules'), join(temporary, 'node_modules'));
  for (const name of await readdir(join(root, 'src'), { recursive: true })) {
    if (!/\.tsx?$/.test(name) || name === 'main.tsx') continue;
    const source = await readFile(join(root, 'src', name), 'utf8');
    const compiled = ts.transpileModule(source, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
    await mkdir(dirname(join(temporary, name)), { recursive: true });
    await writeFile(join(temporary, name.replace(/\.tsx?$/, '.mjs')), compiled.replace(/from '(\.{1,2}\/[^']+)\.ts'/g, "from '$1'").replace(/from '(\.{1,2}\/[^']+)'/g, "from '$1.mjs'"));
  }
  const { default: App } = await import(pathToFileURL(join(temporary, 'App.mjs')).href);
  const { cloudSearchIndex, labSearchIndex } = await import(pathToFileURL(join(temporary, 'app/search/index.mjs')).href);
  const { prepareSearch, searchResults, searchTerms } = await import(pathToFileURL(join(temporary, 'app/search/ranking.mjs')).href);
  const cloudIndex = cloudSearchIndex({
    employees: [{ id: 'employee-test', name: 'Алёна Тест', email: 'alena@example.test', department: 'Отдел прототипов' }],
    groups: [{ id: 'group-test', name: 'Группа испытаний', description: 'Внутренние проверки', count: 0 }],
    multiGroups: [{ id: 'multi-system-everyone', name: '@everyone', systemGroup: 'everyone', count: 0 }],
    roles: [{ id: 'role-test', name: 'Роль испытаний', count: 0 }],
    devices: [{ id: 'device-test', name: 'Тестовый зал', uri: 'sip:room@example.test' }],
    canViewAudit: false,
  });
  const find = (index, query) => searchResults(prepareSearch(index), searchTerms(query));
  assert.equal(find(cloudIndex, 'ТЕСТ АЛЕНА')[0].route.id, 'employee-test');
  assert.equal(find(cloudIndex, 'прототипов alena')[0].route.id, 'employee-test');
  assert.equal(find(cloudIndex, 'Внутренние проверки')[0].route.id, 'group-test');
  assert.equal(find(cloudIndex, 'everyone')[0].route.section, 'multi-groups');
  assert.equal(find(cloudIndex, 'Роль испытаний')[0].route.section, 'roles');
  assert.equal(find(cloudIndex, 'Google Calendar')[0].route.resourceId, 'Google Calendar');
  assert.equal(find(cloudIndex, 'sip:room')[0].route.resourceId, 'device-test');
  assert(!cloudIndex.some(result => ['audit', 'overview'].includes(result.route.section)));
  assert.equal(find(cloudIndex, 'mfa').length, 0);
  const labIndex = labSearchIndex('reduced', 'unavailable');
  assert.equal(find(labIndex, 'fqdn')[0].route.tab, 'fqdn');
  assert.equal(find(labIndex, 'Демо-команда')[0].route.resourceId, 'Демо-команда');
  assert(!labIndex.some(result => result.route.section.startsWith('mail-') || result.category === 'employees'));
  assert(!labSearchIndex('storage-outage', 'success').some(result => result.route.section === 'drive-shared'));
  assert(!labIndex.some(result => result.route.section === 'integrations'));
  console.log('PASS Global search ranking, live entity indexing, and mode visibility');
  const { displayedEmployeeRoles, indexEmployeeRoles } = await import(pathToFileURL(join(temporary, 'employee-table-roles.mjs')).href);
  const membershipIndex = indexEmployeeRoles([
    { id: 'role-b', name: 'Вторая роль', details: { members: [{ id: 'yorke' }, { id: 'employee-001' }] } },
    { id: 'role-a', name: 'Первая роль', details: { members: [{ id: 'employee-001' }] } },
    { id: 'legacy', name: 'Несопоставленная роль', details: { members: [{ id: 'unmapped' }] } },
    { id: 'baseline', name: '@everyone', systemGroup: 'everyone', details: { members: [{ id: 'employee-001' }] } },
    { id: 'role-everyone', name: '@everyone', details: { members: [{ id: 'employee-001' }] } },
  ]);
  const employee = { id: 'employee-001', role: 'employee', status: 'active' };
  assert.deepEqual(displayedEmployeeRoles(employee, membershipIndex), [
    ['@everyone', '@everyone'], ['role-b', 'Вторая роль'], ['role-a', 'Первая роль'],
  ]);
  assert.deepEqual(displayedEmployeeRoles({ id: 'employee-200', role: 'guest', status: 'active' }, membershipIndex), []);
  assert.deepEqual(displayedEmployeeRoles({ ...employee, status: 'requested' }, membershipIndex), []);
  console.log('PASS Employees role display uses saved membership order and respects the baseline boundary');
  const { makeTheme } = await import(pathToFileURL(join(temporary, 'theme.mjs')).href);
  const { colorEntries, colorVariables } = await import(pathToFileURL(join(temporary, 'design-system/catalog.mjs')).href);
  const { default: DesignSystemPage } = await import(pathToFileURL(join(temporary, 'design-system/pages/DesignSystemPage.mjs')).href);
  for (const dark of [false, true]) {
    const theme = makeTheme(dark);
    assert.equal(theme.components.MuiTableCell.styleOverrides.head.lineHeight, '1.5rem');
    const tokens = colorEntries(theme);
    assert.equal(new Set(tokens.map(token => token.name)).size, tokens.length);
    assert(tokens.some(token => token.name === 'action.disabled' && token.value === theme.palette.action.disabled));
    const html = renderToStaticMarkup(React.createElement(DesignSystemPage, { dark, onBack() {} }));
    for (const token of tokens) {
      assert(html.includes(`data-color-token="${token.name}"`));
      assert(html.includes(`>${token.value}<`));
      assert.equal(colorVariables(theme)[token.cssVariable], token.value);
      assert(html.includes(`Скопировать значение ${token.name}`));
    }
    assert(!html.includes('ds-application-label'));
    assert(!html.includes('data-application'));
    assert(html.includes(`data-color-mode="${dark ? 'dark' : 'light'}"`));
  }
  console.log('PASS shared design-system catalogs in light and dark modes without application branches');
  globalThis.location = { pathname: '/design-system', hash: '', search: '' };
  const productionHtml = renderToStaticMarkup(React.createElement(App));
  assert(!productionHtml.includes('data-design-system'));
  console.log('PASS design-system route unavailable outside development');

  globalThis.location = { pathname: '/cloud/products', hash: '', search: '' };
  const productsHtml = renderToStaticMarkup(React.createElement(App));
  assert(productsHtml.includes('Управление продуктами организации'));
  const sidebar = productsHtml.match(/<nav[^>]+aria-label="Разделы админ-панели"[^>]*>(.*?)<\/nav>/s)?.[1];
  assert(sidebar, 'Cloud sidebar is present');
  assert.equal((sidebar.match(/id="cloud-sidebar-products"/g) ?? []).length, 1);
  assert.match(sidebar, /<div[^>]+id="cloud-sidebar-products"[^>]*>Продукты<\/div>/);
  assert.doesNotMatch(sidebar, /aria-current="page"|>Продукты<\/span>/);
  const organizationGroup = sidebar.match(/<section[^>]+aria-labelledby="cloud-sidebar-organization"[^>]*>(.*?)<\/section>/s)?.[1];
  assert(organizationGroup, 'Cloud organization entries are present');
  assert.deepEqual(Array.from(organizationGroup.matchAll(/<span[^>]*>([^<]+)<\/span>/g), match => match[1]), [
    'Организация', 'Сотрудники', 'Группы (сейчас)', 'Группы (мульти)', 'Роли', 'Команды', 'Домены', 'Федерации', 'Брендирование',
  ]);
  assert.match(organizationGroup, /<button[^>]+aria-label="Добавить сотрудника"/);
  const productGroup = sidebar.match(/<section[^>]+aria-labelledby="cloud-sidebar-products"[^>]*>(.*?)<\/section>/s)?.[1];
  assert(productGroup, 'Product entries belong to an independently labelled group');
  assert.doesNotMatch(productGroup, /<a\b|<button[^>]+\sdisabled(?:\s|=|>)/);
  assert.equal((productGroup.match(/aria-expanded="false"/g) ?? []).length, 2);
  assert.equal((productGroup.match(/aria-description="Внешняя админ-панель не подключена"/g) ?? []).length, 5);
  assert.match(productGroup, /icons-sidebar\/IconButton-2\.svg/);
  const productNames = ['Чаты', 'Встречи', 'Доски', 'Диск', 'Почта', 'Календарь', 'Документы'];
  const labels = Array.from(productGroup.matchAll(/<span[^>]*>(Встречи и мероприятия|Чаты|Доски|Почта|Календарь|Диск|Документы)<\/span>/g), match => match[1]);
  assert.deepEqual(labels, productNames.map(label => label === 'Встречи' ? 'Встречи и мероприятия' : label));
  const catalog = productsHtml.match(/<ul[^>]+aria-label="Продукты"[^>]*>(.*?)<\/ul>/s)?.[1];
  assert(catalog, 'Products render as a separate catalog list');
  for (const product of productNames) {
    assert(catalog.includes(`>${product}</h2>`));
  }
  assert.equal((catalog.match(/Настройки пока недоступны/g) ?? []).length, 1);
  assert.equal((catalog.match(/Внешняя админ-панель не подключена/g) ?? []).length, 5);
  assert.equal((catalog.match(/<button\b/g) ?? []).length, 1);
  assert(catalog.includes('Чаты — открыть администрирование'));
  assert.doesNotMatch(catalog, /<a\b/);
  console.log('PASS Cloud Products catalog exposes chat moderation and keeps unconfigured destinations inactive');

  globalThis.location = { pathname: '/cloud/chats-moderation', hash: '', search: '' };
  const moderation = renderToStaticMarkup(React.createElement(App));
  assert.match(moderation, /<h1\b[^>]*>Модерирование<\/h1>/);
  const chatMenu = moderation.match(/<ul[^>]+id="cloud-sidebar-chats-children"[^>]*>(.*?)<\/ul>/s)?.[1];
  assert(chatMenu, 'Chats has a submenu');
  assert.equal((chatMenu.match(/<button\b/g) ?? []).length, 1);
  assert.match(chatMenu, /aria-current="page"/);
  assert(chatMenu.includes('>Модерирование</span>'));
  const tabs = Array.from(moderation.matchAll(/<button[^>]+role="tab"[^>]*>(.*?)<\/button>/gs), match => match[1]);
  for (const label of ['Каналы', 'Групповые чаты', 'Личные сообщения']) assert(tabs.some(tab => tab.includes(label)));
  for (const heading of ['Каналов пока нет', 'Групповых чатов пока нет', 'Личных сообщений пока нет']) {
    assert(moderation.includes(`>${heading}</h2>`));
  }
  globalThis.location = { pathname: '/cloud/teams', hash: '', search: '' };
  const teams = renderToStaticMarkup(React.createElement(App));
  assert.match(teams, /<h1\b[^>]*>Команды<\/h1>/);
  assert(teams.includes('>Команд пока нет</h2>') && teams.includes('Добавить команду'));
  console.log('PASS Cloud chat moderation and Teams render their tabs and empty states');

  for (const path of ['/cloud/monitoring', '/cloud/monitoring/245690378', '/cloud/monitoring/missing']) {
    globalThis.location = { pathname: path, hash: '', search: '' };
    const html = renderToStaticMarkup(React.createElement(App));
    assert(html.includes(path.endsWith('/missing') ? 'Мероприятие не найдено' : path.endsWith('/245690378') ? 'Участники мероприятия' : 'ID или название мероприятия'));
    assert(!html.includes('Запись не найдена. Возможно'));
  }
  console.log('PASS Cloud monitoring list, selected event and missing-event routed renders');

  const { activityByActor, commitRoleUpdate, groupAuditEvents, isStoredRoleEvent, recordPermissionOverride, sampleRoleEvents } = await import(pathToFileURL(join(temporary, 'cloud/role-audit.mjs')).href);
  const { employeeSeed, createEmployeeDatabase } = await import(pathToFileURL(join(temporary, 'employee-data.mjs')).href);
  const { people } = await import(pathToFileURL(join(temporary, 'group-model.mjs')).href);
  const { exampleRole } = await import(pathToFileURL(join(temporary, 'role-scenarios.mjs')).href);
  const auditContext = {
    at: '2026-12-01T11:00:00Z', organization: 'Организация для проверки', employees: employeeSeed, source: 'interaction',
  };
  const role = exampleRole('role-test', 'Роль для проверки');
  let roleState = commitRoleUpdate({ roles: [], events: [] }, [role], { ...auditContext, id: 'create' });
  const editedRole = structuredClone(role);
  editedRole.name = 'Роль после переименования';
  editedRole.details.role.permissionStates.createChannels = 'allow';
  editedRole.details.role.permissionStates.inviteGuests = 'deny';
  roleState = commitRoleUpdate(roleState, [editedRole], { ...auditContext, id: 'edit' });
  assert.deepEqual(roleState.events.map(event => event.type), ['role.renamed', 'role.permissions-changed', 'role.created']);
  assert.deepEqual(roleState.events[1].changes.map(({ field, before, after }) => [field, before, after]), [
    ['permissions.createChannels', 'Не задано', 'Разрешено'], ['permissions.inviteGuests', 'Не задано', 'Запрещено'],
  ]);
  assert.equal(commitRoleUpdate(roleState, [structuredClone(editedRole)], { ...auditContext, id: 'no-op' }).events, roleState.events);
  const preferenceOnly = structuredClone(editedRole);
  preferenceOnly.details.role.settingStates = { camera: 'allow' };
  assert.equal(commitRoleUpdate(roleState, [preferenceOnly], { ...auditContext, id: 'preference' }).events, roleState.events);

  const scopeTarget = exampleRole('scope-target', 'Доступная цель');
  const scopedRole = structuredClone(role);
  scopedRole.details.role.permissionStates.communication = 'allow';
  scopedRole.details.permissions.communication = 'groups';
  scopedRole.details.permissions.communicationGroups = ['deleted-role', scopeTarget.id];
  const normalizedRole = structuredClone(scopedRole);
  normalizedRole.name = 'Уточнённое название';
  normalizedRole.details.permissions.communicationGroups = [scopeTarget.id];
  const scopeState = { roles: [scopedRole, scopeTarget], events: [] };
  const normalizedScope = commitRoleUpdate(scopeState, [normalizedRole, scopeTarget], { ...auditContext, id: 'normalize' });
  assert.deepEqual(normalizedScope.events.map(event => event.type), ['role.renamed']);
  const widerRole = structuredClone(normalizedRole);
  widerRole.details.permissions.communication = 'all';
  const scopeChanges = commitRoleUpdate(normalizedScope, [widerRole, scopeTarget], { ...auditContext, id: 'scope' }).events[0].changes;
  assert.deepEqual(scopeChanges.at(-1), { field: 'communicationGroups', label: 'Роли для общения', before: scopeTarget.name, after: 'Не выбраны' });
  const member = people.find(person => person.id === 'yorke');
  const assignedRole = { ...editedRole, details: { ...editedRole.details, members: [member] } };
  roleState = commitRoleUpdate(roleState, [assignedRole], { ...auditContext, id: 'assign' });
  const [assignment] = roleState.events;
  assert.equal(assignment.type, 'role.assigned');
  assert.deepEqual(assignment.employee, { id: employeeSeed[0].id, name: employeeSeed[0].name });
  assert.equal(assignment.organization, auditContext.organization);
  roleState = commitRoleUpdate(roleState, [editedRole], { ...auditContext, id: 'revoke' });
  assert.equal(roleState.events[0].type, 'role.revoked');
  roleState = commitRoleUpdate(roleState, [], { ...auditContext, id: 'delete' });
  assert.equal(roleState.events[0].type, 'role.deleted');
  assert.equal(roleState.events[0].role.name, editedRole.name);
  assert.equal(roleState.events.at(-1).role.name, role.name);
  assert.equal(new Set(roleState.events.map(event => event.id)).size, 6);
  assert.ok(JSON.parse(JSON.stringify(roleState.events)).every(isStoredRoleEvent));
  const bulkRole = { ...editedRole, details: { ...editedRole.details, members: [member, people.find(person => person.id === 'scott')] } };
  const bulkAssignment = commitRoleUpdate({ roles: [editedRole], events: [] }, [bulkRole], { ...auditContext, id: 'bulk-assign' }).events;
  assert.equal(bulkAssignment.length, 1);
  assert.equal(bulkAssignment[0].type, 'role.assigned');
  assert.deepEqual(bulkAssignment[0].employees.map(employee => employee.id), [employeeSeed[0].id, 'scott']);
  assert(isStoredRoleEvent(JSON.parse(JSON.stringify(bulkAssignment[0]))));
  assert.deepEqual(sampleRoleEvents(employeeSeed), sampleRoleEvents(employeeSeed));
  {
    const { resolveEmployeeAccess, readEmployeeOverrides } = await import(pathToFileURL(join(temporary, 'cloud/employee-access.mjs')).href);
    const { ensureSystemGroups } = await import(pathToFileURL(join(temporary, 'multi-model.mjs')).href);
    const { createOrganizationState } = await import(pathToFileURL(join(temporary, 'organization-model.mjs')).href);
    const ordinary = employeeSeed.find(item => item.id === 'employee-002');
    const baseline = ensureSystemGroups([]).find(group => group.systemGroup === 'everyone');
    baseline.details.multiPermissions['product:Чаты'] = 'allow';
    const custom = exampleRole('test-access', 'Назначенная роль');
    custom.details.members = [{ ...ordinary, position: 'Разработчик', source: 'manual' }];
    const accessInput = {
      employee: ordinary, roles: [custom], groups: [baseline],
      defaults: createEmployeeDatabase().settings, organization: createOrganizationState(),
    };
    const channels = input => resolveEmployeeAccess(input).rights.find(right => right.id === 'createChannels');
    const inherited = channels(accessInput);
    assert.equal(inherited.inherited, 'allow');
    assert.equal(inherited.applied[0].type, 'baseline');
    assert.equal(inherited.restriction, undefined);
    const exception = channels({ ...accessInput, overrides: { createChannels: 'deny' } });
    assert.equal(exception.effective, 'deny');
    assert.equal(exception.inherited, 'allow');
    assert.equal(exception.overrideApplied, true);
    const group = ensureSystemGroups([{ ...custom, id: 'test-group' }]).find(item => item.id === 'test-group');
    const denied = { ...custom, details: { ...custom.details, role: { ...custom.details.role, permissionStates: { createChannels: 'deny' } } } };
    group.details.multiPermissions = { createChannels: 'allow' };
    const conflict = channels({ ...accessInput, roles: [denied], groups: [group, baseline], overrides: { createChannels: 'allow' } });
    assert.equal(conflict.effective, 'conflict');
    assert.equal(conflict.overrideApplied, false);
    for (const protectedEmployee of [{ ...ordinary, role: 'guest' }, { ...ordinary, role: 'owner' }, { ...ordinary, status: 'invited' }]) {
      assert.equal(channels({ ...accessInput, employee: protectedEmployee, overrides: { createChannels: 'allow' } }).effective, 'unknown');
    }
    const blockedProduct = structuredClone(baseline);
    blockedProduct.details.multiPermissions['product:Чаты'] = 'deny';
    assert.equal(channels({ ...accessInput, groups: [blockedProduct], overrides: { createChannels: 'allow' } }).overrideApplied, false);
    const preferences = resolveEmployeeAccess({ ...accessInput, employee: { ...ordinary, individualSettings: { camera: true, recordingAccess: 'link' } } }).preferences;
    assert.equal(preferences.find(item => item.key === 'camera').effective, true);
    assert.equal(preferences.find(item => item.key === 'recordingAccess').effective, 'link');

    const actor = { id: employeeSeed[0].id, name: employeeSeed[0].name };
    const context = { ...auditContext, id: 'employee-exception', actor };
    const exceptionState = recordPermissionOverride(roleState, context, ordinary, 'createChannels', 'Создавать каналы', 'deny');
    assert.equal(exceptionState.events[0].employee.id, ordinary.id);
    assert.equal(activityByActor(exceptionState.events, ordinary.id).length, 0);
    assert.equal(activityByActor(exceptionState.events, actor.id).length, 1);
    assert.equal(recordPermissionOverride(exceptionState, context, ordinary, 'createChannels', 'Создавать каналы', 'deny'), exceptionState);
    assert.deepEqual(readEmployeeOverrides({ ...exceptionState.permissionOverrides, bad: { upload: 'allow' } }), exceptionState.permissionOverrides);
    const resetState = recordPermissionOverride(exceptionState, { ...context, id: 'reset-exception' }, ordinary, 'createChannels', 'Создавать каналы', 'inherit');
    assert.deepEqual(resetState.permissionOverrides, {});
    assert(resetState.events.every(isStoredRoleEvent));
    const newGroup = structuredClone(group);
    newGroup.details.inviteToken = 'test-token-must-not-be-in-audit';
    const rotations = groupAuditEvents([group], [newGroup], context);
    assert.equal(rotations[0].type, 'group.invitation-rotated');
    assert(!JSON.stringify(rotations).includes(newGroup.details.inviteToken));
    console.log('PASS Employee access precedence, experimental limits, settings, and actor/target audit separation');

    for (const [path, title] of [['/cloud/employees/employee-001', 'Фома Йоркин'], ['/cloud/employees/missing', 'Сотрудник не найден']]) {
      globalThis.location = { pathname: path, hash: '', search: '' };
      const html = renderToStaticMarkup(React.createElement(App));
      assert(html.includes(title));
      assert(!html.includes('Запись не найдена. Возможно'));
      if (!path.endsWith('/missing')) assert(html.includes('Посмотреть как сотрудник'));
    }
    globalThis.location = { pathname: '/cloud/audit', hash: '', search: '?actor=employee-001' };
    const actorAudit = renderToStaticMarkup(React.createElement(App));
    assert(actorAudit.includes('Инициатор · Фома Йоркин'));
    assert(!actorAudit.includes('Майкл Скотт'));
    console.log('PASS Employee profile, missing record, and actor-filtered journal routes');
  }

  globalThis.location = { pathname: '/cloud/audit', hash: '', search: '' };
  const roleCopies = new Map([['mts-link-roles-prototype-v1', JSON.stringify({ version: 2, ...roleState })]]);
  globalThis.localStorage = { getItem: key => roleCopies.get(key) ?? null };
  const auditHtml = renderToStaticMarkup(React.createElement(App));
  assert(auditHtml.includes('События управления доступом'));
  assert(auditHtml.includes('Роль после переименования'));
  assert(auditHtml.includes('3 сотрудника'));
  assert(auditHtml.includes('Сведения о событии'));
  assert(!auditHtml.includes('В журнале пока отображаются только события'));
  roleCopies.set('mts-link-roles-prototype-v1', JSON.stringify([role]));
  globalThis.location = { pathname: '/cloud/roles/role-test', hash: '', search: '' };
  assert(renderToStaticMarkup(React.createElement(App)).includes('Роль для проверки'));
  delete globalThis.localStorage;
  console.log('PASS role audit snapshots, diff grouping, assignments, storage compatibility and routed render');

  const { readWorkingCopy, writeWorkingCopy } = await import(pathToFileURL(join(temporary, 'shared/admin-ui.mjs')).href);
  const { brandingKey, brandingSeed, isBrandingState } = await import(pathToFileURL(join(temporary, 'shared/branding/model.mjs')).href);
  const brandingCopies = new Map();
  globalThis.localStorage = { getItem: key => brandingCopies.get(key) ?? null, setItem: (key, value) => brandingCopies.set(key, value) };
  const cloudBranding = brandingSeed();
  cloudBranding.templates[0].name = 'Облачный пример';
  writeWorkingCopy(brandingKey('cloud'), cloudBranding);
  writeWorkingCopy(brandingKey('on-prem'), brandingSeed());
  assert.equal(readWorkingCopy(brandingKey('cloud'), brandingSeed, isBrandingState).templates[0].name, 'Облачный пример');
  assert.equal(readWorkingCopy(brandingKey('on-prem'), brandingSeed, isBrandingState).templates[0].name, 'Демоорганизация');
  brandingCopies.set(brandingKey('cloud'), '{invalid');
  assert.deepEqual(readWorkingCopy(brandingKey('cloud'), brandingSeed, isBrandingState), brandingSeed());
  globalThis.localStorage = { getItem() { throw new Error('Unavailable'); }, setItem() { throw new Error('Unavailable'); } };
  assert.deepEqual(readWorkingCopy(brandingKey('cloud'), brandingSeed, isBrandingState), brandingSeed());
  assert.equal(writeWorkingCopy(brandingKey('cloud'), cloudBranding), false);
  console.log('PASS Branding isolated persistence, scoped reset, malformed and unavailable storage');

  const { ORGANIZATION_STORAGE, createOrganizationState, loadOrganizationState, organizationInvitationUrl, rotateOrganizationInvitation } = await import(pathToFileURL(join(temporary, 'organization-model.mjs')).href);
  const original = createOrganizationState();
  const workingCopy = createOrganizationState();
  workingCopy.overview.name = 'Организация для проверки';
  workingCopy.overview.invitation = rotateOrganizationInvitation(workingCopy.overview.invitation);
  workingCopy.productVisibility['Чаты'] = true;
  workingCopy.rights.createCourses = true;
  workingCopy.settings.camera = true;
  globalThis.localStorage = { getItem: key => key === ORGANIZATION_STORAGE ? JSON.stringify(workingCopy) : null };
  assert.deepEqual(loadOrganizationState(), workingCopy);
  delete workingCopy.settings.desktopSelf;
  assert.deepEqual(loadOrganizationState().settings, { ...workingCopy.settings, desktopSelf: false });
  assert.notEqual(workingCopy.overview.invitation.token, original.overview.invitation.token);
  assert.match(organizationInvitationUrl(workingCopy.overview.invitation.token), /^https:\/\/link\.example\//);
  workingCopy.settings.recordingAccess = 'invalid';
  assert.deepEqual(loadOrganizationState().settings, original.settings);
  assert.equal(loadOrganizationState().productVisibility['Чаты'], true);
  assert.deepEqual(createOrganizationState(), original);
  console.log('PASS Organization working-copy load, validation and reset baseline');
  const { ORGANIZATION_INVITATIONS_STORAGE, initialInvitationCollection, loadInvitationCollection, createInvitation, invitationStatus } = await import(pathToFileURL(join(temporary, 'organization-invitations.mjs')).href);
  const migrated = initialInvitationCollection(workingCopy.overview.invitation.token);
  assert.equal(migrated.links[0].token, workingCopy.overview.invitation.token);
  assert.equal(migrated.links[0].createdAt, null);
  const now = Date.parse('2026-12-01T12:00:00Z');
  const active = createInvitation({ name: 'Тест', days: 1, maxUses: 1 }, now);
  assert.equal(invitationStatus(active, now), 'active');
  assert.equal(invitationStatus(active, now + 86_400_000), 'expired');
  assert.equal(invitationStatus({ ...active, usedCount: 1 }, now), 'exhausted');
  assert.equal(invitationStatus({ ...active, status: 'revoked' }, now), 'revoked');
  assert.notEqual(active.token, createInvitation({ name: 'Тест', days: 1, maxUses: 1 }, now).token);
  globalThis.localStorage = { getItem: key => key === ORGANIZATION_INVITATIONS_STORAGE ? JSON.stringify({ ...migrated, links: [...migrated.links, null, { ...active, status: 'revoked' }] }) : null };
  const restoredInvitations = loadInvitationCollection('demo-different-legacy-token');
  assert.equal(restoredInvitations.links.length, 2);
  assert.equal(restoredInvitations.links[0].token, migrated.links[0].token);
  assert.equal(restoredInvitations.links[1].status, 'revoked');
  console.log('PASS Organization 2B invitation migration, lifecycle, malformed records and token generation');

  for (const [section, version, title] of [['groups', '1', 'Группы (сейчас)'], ['groups', '2', 'Группы (мульти)'], ['groups', '3', 'Роли'], ['api', '1', 'API и вебхуки'], ['employees', '1', 'Сотрудники'], ['organization', '1', 'Организация'], ['organization', '2', 'Организация'], ['organization', '3', 'Организация']]) {
    const stored = new Map([['mts-link-admin-active-section', section], ['mts-link-groups-active-version', version]]);
    globalThis.localStorage = { getItem: key => stored.get(key) ?? null };
    globalThis.location = { hash: '', pathname: '/', search: '' };
    const html = renderToStaticMarkup(React.createElement(App));
    assert.match(html, new RegExp(`<h1[^>]*>${title.replace(/[()]/g, '\\$&')}</h1>`));
    assert.equal((html.match(/aria-label="Сценарии прототипа"/g) || []).length, 1);
    if (section === 'employees') {
      assert(html.includes('aria-label="Сотрудники организации"'));
      assert.equal((html.match(/aria-label="Выбрать: /g) || []).length, 12);
      assert(html.includes('aria-label="Страницы сотрудников"'));
      assert(!html.includes('Виктория Соколова'));
      for (const name of ['Эдуард Обрин', 'Фома Йоркин', 'e.obrien@dundermifflinpaper.com', 'Запросы на вступление · 4', 'Приглашения · 4',
        'Сотрудник', 'Дополнительно', '@everyone', '>Владелец<', '>Админ<', 'Скрытые роли:']) assert(html.includes(name));
      assert(html.indexOf('Открыть профиль: Эдуард Обрин') < html.indexOf('Открыть профиль: Фома Йоркин'));
      assert(!html.includes('>Администраторы<'));
    }
    if (section === 'api') {
      assert(html.includes('aria-label="Ключи API"'));
      for (const label of ['Кадровая система', 'Устаревший', 'Истёк срок', 'Создать ключ', 'Журнал', 'Доступ']) assert(html.includes(label));
      assert(!html.includes('aria-label="Созданные группы"'));
    }
    if (section === 'organization') {
      assert.match(html, /aria-current="page"[^>]*>.*?Организация/);
      const toBe = version === '2';
      assert(html.includes('16,5 ГБ'));
      assert.equal(html.includes('aria-label="Разделы организации"'), !toBe);
      assert.equal(html.includes('aria-label="Защитить ссылку-приглашение паролем"'), toBe);
      assert(!html.includes('aria-label="Разрешить подключение через мобильный браузер"'));
      assert.equal((html.match(/aria-label="Использование хранилища"/g) || []).length, 1);
      for (const key of ['overview', 'productVisibility', 'rights', 'settings', 'telephony']) assert.equal(html.includes(`id="organization-panel-${key}"`), !toBe);
      for (const label of ['Основная информация', 'Ссылки-приглашения', 'Добавление в организацию', 'Управлять ссылками']) assert.equal(html.includes('>' + label + '<'), toBe, label);
      assert(html.includes('>Логотип<'));
      for (const label of ['Телефония', 'Внутренние номера', 'Ссылка для приглашения в организацию']) assert.equal(html.includes('>' + label + '<'), !toBe, label);
      for (const label of ['Возможность создавать курсы', 'Запускать запись при старте мероприятия']) assert.equal(html.includes('aria-label="' + label + '"'), !toBe, label);
      assert(!html.includes('aria-label="Поиск ролей"'));
    }
    console.log(`PASS static render: ${title}`);
  }
  const { functionalGroupRights } = await import(pathToFileURL(join(temporary, 'functional-group-rights.mjs')).href);
  const mockRights = functionalGroupRights.flatMap(section => section.blocks.flatMap(block => block.rights)).filter(right => !right.legacy);
  assert.equal(mockRights.filter(right => right.key.startsWith('chat.')).length, 14);
  assert.equal(mockRights.filter(right => right.key.startsWith('meetings.')).length, 9);
  assert.equal(new Set(mockRights.map(right => right.key)).size, 23);
  globalThis.localStorage = { getItem: () => null };
  const { ensureSystemGroups, permissionState: multiPermissionState } = await import(pathToFileURL(join(temporary, 'multi-model.mjs')).href);
  const { getDetails } = await import(pathToFileURL(join(temporary, 'group-model.mjs')).href);
  const seeded = ensureSystemGroups([]);
  const baseline = seeded.find(group => group.systemGroup === 'everyone');
  baseline.details.multiPermissions.createCourses = 'unset';
  baseline.details.role.preferences.camera = false;
  baseline.details.role.settingStates.camera = 'deny';
  const normalized = ensureSystemGroups(seeded).find(group => group.systemGroup === 'everyone');
  assert.equal(normalized.details.multiPermissions.createCourses, 'deny');
  assert.equal(normalized.details.role.settingStates.camera, 'deny');
  assert(!Object.values(normalized.details.multiPermissions).includes('unset'));
  assert.equal(multiPermissionState(undefined, 'createCourses', false), 'unset');
  const custom = { id: 'custom', name: 'Custom', manager: '', count: 0 };
  custom.details = getDetails(custom);
  custom.details.multiPermissions = { createCourses: 'unset', upload: 'deny' };
  custom.details.role = { preferences: { camera: false }, settingStates: { microphone: 'unset' } };
  const before = structuredClone(custom);
  ensureSystemGroups([custom, normalized]);
  assert.deepEqual(custom, before);
  console.log('PASS baseline normalization and custom configured-state preservation');
  for (const [system, label] of [
    ['everyone', 'Пользовательская'],
    ['guest', 'Пользовательская'],
    ['owner', 'Административная'],
    ['administrator', 'Административная'],
  ]) {
    globalThis.location = { pathname: '/cloud/multi-groups/multi-system-' + system, search: '', hash: '' };
    const html = renderToStaticMarkup(React.createElement(App));
    assert.match(html, new RegExp('<div(?=[^>]*role="combobox")(?=[^>]*aria-disabled="true")[^>]*>' + label + '</div>'));
    console.log(`PASS fixed Multi-Groups type: ${system}`);
  }
  for (const [tab, labels] of [
    ['permissions', mockRights.map(right => right.label)],
    ['settings', ['Настройки', 'Автоматически начинать запись встреч', 'Тип ссылки-приглашения по умолчанию']],
    ['products', ['Доступ к продуктам', 'ИИ-помощник', 'Диск']],
  ]) {
    globalThis.location = { pathname: '/cloud/multi-groups/multi-system-everyone', search: '?tab=' + tab, hash: '' };
    const html = renderToStaticMarkup(React.createElement(App));
    assert.match(html, /<h1[^>]*>@everyone<\/h1>/);
    assert(html.includes('role="tabpanel" id="group-panel-' + tab + '"'));
    for (const label of labels) assert(html.includes(label), label);
    console.log(`PASS @everyone render: ${tab}`);
  }
  const { default: ChatsFeatures } = await import(pathToFileURL(join(temporary, 'on-prem/ChatsFeatures.mjs')).href);
  const { applyFeature: applyChat, featureSeed: chatSeed } = await import(pathToFileURL(join(temporary, 'on-prem/chats-model.mjs')).href);
  const chatState = applyChat({ ...chatSeed(), scenario: 'demo' }, { feature: 'demo-chats-b', scope: 'organization', user: '', enabled: true });
  globalThis.localStorage = { getItem: key => key === 'mts-link-on-prem-chats-features-v1' ? JSON.stringify(chatState) : null };
  const chatHtml = renderToStaticMarkup(React.createElement(ChatsFeatures));
  for (const label of ['Функциональность Чатов', 'История функциональности Чатов', 'demo-chats-a', 'demo-chats-b', 'Актуальная', 'Включение']) assert(chatHtml.includes(label));
  for (const label of ['demo-meetings-', 'Функциональность Встреч', '>Продукт<']) assert(!chatHtml.includes(label));
  console.log('PASS Chats demo catalogue, resulting state and isolated history render');
  for (const [path, title] of [['/cloud/branding', 'Брендирование'], ['/on-prem/branding', 'Брендирование'], ['/cloud/certificate', 'Сертификат'], ['/cloud/analytics', 'Аналитика'], ['/cloud/devices', 'Мои устройства'], ['/cloud/siem', 'Настройки SIEM'], ['/cloud/dlp', 'Настройки DLP'], ['/cloud/integrations', 'Интеграции'], ['/cloud/paid-events', 'Платные мероприятия'], ['/cloud/sso', 'Настройки SSO'], ['/cloud/federations', 'Федерации'], ['/cloud/organization', 'Организация'], ['/cloud/security', 'Безопасность'], ['/cloud/employees', 'Сотрудники'], ['/cloud/roles', 'Роли'], ['/on-prem/accounts', 'Аккаунты'], ['/on-prem/security', 'Безопасность'], ['/on-prem/servers', 'Серверы и сеть'], ['/on-prem/smtp', 'Настройки SMTP'], ['/on-prem/certificates', 'Сертификаты'], ['/on-prem/license', 'Лицензия'], ['/on-prem/network', 'Сетевые настройки'], ['/on-prem/meetings-media', 'ВКС и медиа'], ['/on-prem/meetings-settings', 'Управление функциональностью'], ['/on-prem/chats-settings', 'Управление функциональностью']]) {
    globalThis.localStorage = { getItem: () => null };
    globalThis.location = { pathname: path, hash: '', search: '' };
    const html = renderToStaticMarkup(React.createElement(App));
    assert.match(html, new RegExp(`<h1[^>]*>${title.replace(/[()]/g, '\\$&')}</h1>`));
    assert(html.includes('Режим администрирования: ' + (path.startsWith('/cloud') ? 'Cloud' : 'On-prem')));
    if (path === '/cloud/sso') {
      for (const label of ['Идентификация', 'Синхронизация сотрудников', 'Протокол и настройки провайдера идентификации', 'Домены', 'Проверить работу', 'Изменить данные', '••••••••••••']) assert(html.includes(label));
      assert.equal((html.match(/aria-label="Действия: [^"]*?paper\.example"/g) || []).length, 2);
      assert.match(html, /aria-current="page"[^>]*>.*?SSO/);
    }
    if (path === '/cloud/security') {
      assert(html.includes('Раздел «Безопасность» пока не представлен.'));
      assert(!html.includes('Разрешённые типы файлов'));
      assert(!html.includes('Контроль передачи конфиденциальных файлов'));
    }
    if (path === '/cloud/federations') {
      for (const label of ['Приглашения · 3', 'Доверенные организации · 3', 'Показать ещё 1', 'Домен отсутствует', 'arcadefire.mts-link.ca']) assert(html.includes(label));
      assert.equal((html.match(/aria-label="Принять приглашение: /g) || []).length, 2);
      assert.equal((html.match(/aria-label="Изменить организацию: /g) || []).length, 3);
      assert(!html.includes('Northline Studio'));
    }
    console.log(`PASS routed render: ${path}`);
  }
  const { productPages } = await import(pathToFileURL(join(temporary, 'on-prem/product-admin-model.mjs')).href);
  for (const [section, page] of Object.entries(productPages)) {
    globalThis.localStorage = { getItem: () => null };
    globalThis.location = { pathname: '/on-prem/' + section, hash: '', search: '' };
    const html = renderToStaticMarkup(React.createElement(App));
    assert(html.includes('aria-label="Функции: ' + page.title + '"'));
    assert(html.includes('aria-current="page"'));
    for (const tab of page.tabs) assert(html.includes(tab), section + ': ' + tab);
    console.log('PASS product administration render: ' + section);
  }
  for (const mode of ['on-prem', 'on-prem-lab']) {
    for (const scenario of ['reduced', 'mail-outage']) {
      globalThis.localStorage = { getItem: key => key === `mts-link-${mode}-product-installation-v1` ? JSON.stringify({ version: 1, scenario }) : null };
      globalThis.location = { pathname: `/${mode}/mail-aliases`, hash: '', search: '' };
      const html = renderToStaticMarkup(React.createElement(App));
      assert(html.includes(scenario === 'reduced' ? 'Продукт не установлен' : 'Продукт установлен, но его администрирование недоступно'));
      const sidebar = html.match(/<nav[^>]+aria-label="Разделы админ-панели"[^>]*>(.*?)<\/nav>/s)?.[1];
      assert(sidebar, `${mode} sidebar is present`);
      assert.match(sidebar, /<button[^>]+aria-label="Добавить аккаунт"/);
      assert.equal(sidebar.includes('id="on-prem-mail-toggle"'), scenario !== 'reduced');
      assert(sidebar.includes('id="on-prem-drive-toggle"'));
      assert.equal(sidebar.includes('>Обзор системы</span>'), mode === 'on-prem-lab');
      console.log(`PASS ${mode} product installation render: ${scenario}`);
    }
    globalThis.location = { pathname: `/${mode}/network`, hash: '', search: '' };
    const html = renderToStaticMarkup(React.createElement(App));
    const currentItem = html.match(/<button[^>]+aria-current="page"[^>]*>(.*?)<\/button>/s)?.[1];
    assert(currentItem?.includes('>Серверы и сеть</span>'), `${mode} network settings keep the servers entry selected`);
  }
} finally {
  delete globalThis.localStorage;
  delete globalThis.location;
  await rm(temporary, { recursive: true, force: true });
}
