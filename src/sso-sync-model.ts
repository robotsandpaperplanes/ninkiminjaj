import type { Group } from './data';
import type { Employee } from './employee-data';
import type { Member } from './group-model';

export const SYNC_STORAGE = 'mts-link-admin-sso-sync-v1';
export const connectorTypes = { mts: 'Коннектор МТС Линк', local: 'Локальный коннектор' } as const;
export const targetTypes = { group: 'Группа', channel: 'Канал', chat: 'Групповой чат' } as const;
export const directoryGroups = [{ id: 'ad-sales', name: 'Продажи Санкт-Петербург' }, { id: 'ad-office', name: 'Офис' }, { id: 'ad-support', name: 'Поддержка' }];
export type Connector = {
  id: string; name: string; type: keyof typeof connectorTypes; provider: string; host: string; port: string;
  ldapVersion: '3'; encryption: 'none'; domain: string; baseFilter: string; referrals: boolean;
  login: string; passwordConfigured: boolean; enabled: boolean; status: 'success' | 'problem' | 'never';
  lastSuccess: number | null; tokenExpires: number; tokenRevision: number; groupIds: string[];
};
export type Condition = { id: string; type: 'group' | 'attribute'; groupId: string; attribute: 'city' | 'dept'; operator: 'eq' | 'neq'; value: string };
export type Rule = {
  id: string; name: string; connectorId: string; targetType: keyof typeof targetTypes; targetId: string;
  mode: 'mixed'; logic: 'and' | 'or'; conditions: Condition[];
  status: 'active' | 'ready' | 'error' | 'draft'; updated: number;
  managedIds: string[];
};
export type DirectoryRecord = { id: string; cloudId?: string; label: string; groups: string[]; attributes: { city: string; dept: string }; error?: string };
export type ChangeCategory = 'add' | 'remove' | 'missing' | 'error' | 'unchanged';
export const categoryLabels: Record<ChangeCategory, string> = { add: 'Добавление', remove: 'Исключение', missing: 'Без записи', error: 'Ошибка', unchanged: 'Без изменений' };
export type Change = { key: string; category: ChangeCategory; employeeId?: string; name: string; email: string; reason: string };
export type SyncResult = {
  rule: Rule; source: string; target: string; date: number; rows: Change[]; desiredIds: string[];
  membershipBefore: string; connectorBefore: string; directoryBefore: string;
};
export type SyncOperation = { id: string; kind: 'rule' | 'connector'; connectorId: string; ruleId?: string; started: number; finished?: number; status: 'running' | 'success' | 'partial' | 'error'; result?: SyncResult; message: string };
export type SyncState = { version: 1; connectors: Connector[]; rules: Rule[]; operations: SyncOperation[] };
export const syncDate = (value: number) => new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', dateStyle: 'short', timeStyle: 'short' }).format(value);
export const newSyncId = () => globalThis.crypto?.randomUUID?.() ?? `demo-${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function emptyConnector(): Connector {
  return { id: newSyncId(), name: 'LDAP-коннектор', type: 'mts', provider: 'FreeIPA (Ald Pro)', host: '', port: '389', ldapVersion: '3', encryption: 'none', domain: '', baseFilter: '(objectClass=person)', referrals: false, login: '', passwordConfigured: false, enabled: true, status: 'never', lastSuccess: null, tokenExpires: Date.now() + 365 * 86400000, tokenRevision: 0, groupIds: [] };
}
export function emptyRule(): Rule {
  return { id: newSyncId(), name: '', connectorId: '', targetType: 'group', targetId: '', mode: 'mixed', logic: 'and', conditions: [], status: 'draft', updated: Date.now(), managedIds: [] };
}
export function newCondition(): Condition { return { id: newSyncId(), type: 'group', groupId: directoryGroups[0].id, attribute: 'city', operator: 'eq', value: '' }; }

export function createSyncState(now = Date.now()): SyncState {
  const connectors = Array.from({ length: 4 }, (_, index) => ({ ...emptyConnector(), id: `ldap-demo-${index + 1}`, name: ['Корпоративный каталог', 'Каталог филиала', 'Новый каталог', 'Архивный каталог'][index], host: `ldap-${index + 1}.company.example`, tokenExpires: now + 365 * 86400000, domain: 'company.example', login: 'demo_sync', passwordConfigured: true, groupIds: index < 2 ? directoryGroups.map(group => group.id) : [], enabled: index !== 3, status: (index === 0 ? 'success' : index === 1 ? 'problem' : 'never') as Connector['status'], lastSuccess: index === 0 ? now - 3600000 : null }));
  const rules = ['active', 'ready', 'error', 'draft', 'draft'].map((status, index) => ({ ...emptyRule(), id: `rule-demo-${index + 1}`, name: ['Каталог: сотрудники офиса', 'Продажи Санкт-Петербург', 'Проверка данных филиала', 'Новое назначение', 'Архивное назначение'][index], connectorId: connectors[index === 2 ? 1 : index === 4 ? 3 : 0].id, targetId: index === 0 ? 'office' : 'education', conditions: [{ ...newCondition(), id: `condition-demo-${index}`, type: 'attribute' as const, attribute: 'city' as const, value: index === 0 ? 'Москва' : 'Санкт-Петербург' }], status: status as Rule['status'], updated: now - index * 3600000 }));
  return { version: 1, connectors, rules, operations: [] };
}

// Explicit demo crosswalk; email is display metadata, never the identity join key.
const legacyIds: Record<string, string> = { obrien: 'employee-004', yorke: 'employee-001', bellamy: 'employee-006' };
export const cloudMemberId = (member: Member) => legacyIds[member.id] ?? member.id;
export function mockDirectory(employees: Employee[]): DirectoryRecord[] {
  const fixtures: [string, string, string, string[]][] = [
    ['employee-001', 'Санкт-Петербург', 'salt', ['ad-sales']],
    ['employee-004', 'Санкт-Петербург', 'salt', ['ad-sales']],
    ['employee-006', 'Москва', 'operations', ['ad-office']],
    ['employee-075', 'Санкт-Петербург', 'sales', ['ad-sales']],
    ['employee-076', 'Казань', 'support', ['ad-support']],
  ];
  return [...fixtures.map(([cloudId, city, dept, groups], index) => ({ id: `ldap-record-${index + 1}`, cloudId, label: employees.find(employee => employee.id === cloudId)?.name ?? `Запись LDAP ${index + 1}`, groups, attributes: { city, dept } })),
    { id: 'ldap-unlinked', label: 'Запись LDAP без связи с сотрудником', groups: ['ad-sales'], attributes: { city: 'Санкт-Петербург', dept: 'salt' } },
    { id: 'ldap-invalid', cloudId: 'employee-002', label: 'Некорректная запись LDAP', groups: ['ad-sales'], attributes: { city: 'Санкт-Петербург', dept: 'salt' }, error: 'Демонстрационная ошибка чтения атрибутов LDAP' }];
}
export function compatibleTypes(connectors: Connector[], editingId?: string): (keyof typeof connectorTypes)[] {
  const inventory = connectors.filter(connector => connector.id !== editingId);
  return inventory.length ? [...new Set(inventory.map(connector => connector.type))].length === 1 ? [inventory[0].type] : [] : ['mts', 'local'];
}
export function connectorError(connector: Connector, state: SyncState, password = ''): string {
  if (!compatibleTypes(state.connectors, connector.id).includes(connector.type)) return 'Можно добавлять коннектор только того типа, который уже используется';
  if (!connector.name.trim() || !connector.provider.trim() || !connector.host.trim() || !connector.domain.trim() || !connector.login.trim() || !connector.baseFilter.trim()) return 'Заполните обязательные поля';
  const host = connector.host.trim();
  const validIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(host) && host.split('.').every(part => Number(part) <= 255);
  const validHost = host.length <= 253 && /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*$/i.test(host) && !/^[\d.]+$/.test(host);
  if (!validIp && !validHost) return 'Укажите имя сервера или IPv4-адрес без протокола, порта и пути';
  if (!/^\d+$/.test(connector.port) || Number(connector.port) < 1 || Number(connector.port) > 65535) return 'Порт должен быть целым числом от 1 до 65535';
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*$/i.test(connector.domain.trim())) return 'Укажите корректный домен LDAP';
  if (connector.ldapVersion !== '3' || connector.encryption !== 'none') return 'Параметры протокола не поддерживаются демонстрацией';
  if (!connector.passwordConfigured && !password.trim()) return 'Введите демонстрационный пароль';
  if (password && !password.trim()) return 'Пароль не должен состоять из пробелов';
  return '';
}
export const busyConnector = (state: SyncState, id: string) => state.operations.some(operation => operation.connectorId === id && operation.status === 'running');
export function conditionError(condition: Condition, connector?: Connector): string {
  if (!['group', 'attribute'].includes(condition.type) || !['eq', 'neq'].includes(condition.operator)) return 'Неверный тип условия или сравнения';
  if (condition.type === 'group' && (!directoryGroups.some(group => group.id === condition.groupId) || !connector?.groupIds.includes(condition.groupId))) return 'Выберите группу LDAP, подключённую к источнику';
  if (condition.type === 'attribute' && (!['city', 'dept'].includes(condition.attribute) || !condition.value.trim())) return 'Выберите атрибут и укажите значение';
  return '';
}
export function ruleError(rule: Rule, state: SyncState, groups: Group[], forRun = true): string {
  if (!rule.name.trim()) return 'Введите название правила';
  const connector = state.connectors.find(item => item.id === rule.connectorId);
  if (!connector) return 'Выберите существующий источник каталога';
  if (forRun && !connector.enabled) return 'Источник синхронизации отключен';
  if (busyConnector(state, connector.id)) return 'Дождитесь завершения операции источника';
  if (rule.targetType !== 'group') return 'В прототипе нет каталога каналов и групповых чатов. Выберите группу';
  const target = groups.find(group => group.id === rule.targetId);
  if (!target || target.systemGroup || target.kind || !target.details) return 'Выберите существующую обычную группу';
  if (rule.mode !== 'mixed' || !['and', 'or'].includes(rule.logic)) return 'Режим управления составом не поддерживается';
  const previous = state.rules.find(item => item.id === rule.id);
  if (previous?.managedIds.length && previous.targetId !== rule.targetId) return 'После применения правила смена назначения не поддерживается. Создайте отдельное правило';
  if (!rule.conditions.length) return 'Добавьте хотя бы одно условие';
  return rule.conditions.map(condition => conditionError(condition, connector)).find(Boolean) ?? '';
}
export function matches(record: DirectoryRecord, rule: Rule, connector: Connector): boolean {
  const values = rule.conditions.map(condition => condition.type === 'group'
    ? connector.groupIds.includes(condition.groupId) && (condition.operator === 'eq' ? record.groups.includes(condition.groupId) : !record.groups.includes(condition.groupId))
    : condition.operator === 'eq' ? record.attributes[condition.attribute] === condition.value.trim() : record.attributes[condition.attribute] !== condition.value.trim());
  return values.length > 0 && (rule.logic === 'and' ? values.every(Boolean) : values.some(Boolean));
}
const fingerprint = (group: Group) => JSON.stringify(group.details?.members ?? []);
const connectorFingerprint = (connector: Connector) => JSON.stringify(connector);
export function previewRule(rule: Rule, state: SyncState, employees: Employee[], groups: Group[], now = Date.now()): SyncResult | string {
  const error = ruleError(rule, state, groups);
  if (error) return error;
  const connector = state.connectors.find(item => item.id === rule.connectorId)!;
  const group = groups.find(item => item.id === rule.targetId)!;
  const records = mockDirectory(employees);
  const members = group.details!.members;
  const rows: Change[] = [];
  const desiredIds: string[] = [];
  for (const record of records.filter(item => matches(item, rule, connector))) {
    const employee = employees.find(item => item.id === record.cloudId);
    const base = { key: record.id, name: employee?.name ?? record.label, email: employee?.email ?? 'Связь с сотрудником не задана', employeeId: employee?.id };
    if (record.error) { if (record.cloudId) desiredIds.push(record.cloudId); rows.push({ ...base, category: 'error', reason: record.error }); }
    else if (!employee) { if (record.cloudId) desiredIds.push(record.cloudId); rows.push({ ...base, category: 'missing', reason: 'Нет явного соответствия с текущим сотрудником Cloud; запись не создаётся' }); }
    else {
      desiredIds.push(employee.id);
      const existing = members.find(member => cloudMemberId(member) === employee.id);
      rows.push({ ...base, category: existing ? 'unchanged' : 'add', reason: existing ? 'Уже состоит в группе; источник назначения сохраняется' : 'Назначение по правилу синхронизации' });
    }
  }
  for (const employeeId of state.rules.find(item => item.id === rule.id)?.managedIds ?? []) {
    if (desiredIds.includes(employeeId)) continue;
    const member = members.find(item => cloudMemberId(item) === employeeId);
    if (!member) continue;
    const shared = state.rules.some(item => item.id !== rule.id && item.targetId === rule.targetId && item.managedIds.includes(employeeId));
    rows.push({ key: `previous-${employeeId}`, employeeId, name: member.name, email: member.email,
      category: member.source === 'manual' || shared ? 'unchanged' : 'remove', reason: member.source === 'manual' ? 'Ручное назначение сохраняется' : shared ? 'Назначение сохраняется другим правилом' : 'Больше не соответствует этому правилу; снимается только его назначение' });
  }
  return { rule: structuredClone(rule), source: connector.name, target: group.name, date: now, rows, desiredIds, membershipBefore: fingerprint(group), connectorBefore: connectorFingerprint(connector), directoryBefore: JSON.stringify(records) };
}
export function startRule(state: SyncState, result: SyncResult, employees: Employee[], groups: Group[], now = Date.now()): SyncState | string {
  const current = previewRule(result.rule, state, employees, groups, now);
  if (typeof current === 'string') return current;
  if (current.membershipBefore !== result.membershipBefore || JSON.stringify(current.rows) !== JSON.stringify(result.rows) || current.connectorBefore !== result.connectorBefore || current.directoryBefore !== result.directoryBefore) return 'Данные изменились после предварительного просмотра. Вернитесь назад и повторите проверку';
  if (state.operations.some(operation => operation.status === 'running' && operation.result?.rule.targetId === result.rule.targetId)) return 'Для этой группы уже выполняется синхронизация';
  const rule = { ...result.rule, status: 'ready' as const, updated: now };
  return { ...state, rules: state.rules.some(item => item.id === rule.id) ? state.rules.map(item => item.id === rule.id ? rule : item) : [...state.rules, rule], operations: [{ id: newSyncId(), kind: 'rule', connectorId: rule.connectorId, ruleId: rule.id, started: now, status: 'running', result: structuredClone(result), message: '' }, ...state.operations] };
}
export function startConnector(state: SyncState, connectorId: string, now = Date.now()): SyncState | string {
  const connector = state.connectors.find(item => item.id === connectorId);
  if (!connector?.enabled) return 'Источник синхронизации отключен';
  if (busyConnector(state, connectorId)) return 'Синхронизация уже выполняется';
  return { ...state, operations: [{ id: newSyncId(), kind: 'connector', connectorId, started: now, status: 'running', message: '' }, ...state.operations] };
}
export function advanceSync(state: SyncState, groups: Group[], employees: Employee[], now = Date.now()): { state: SyncState; groups: Group[] } {
  let next = state;
  let nextGroups = groups;
  for (const operation of state.operations.filter(item => item.status === 'running' && now - item.started >= 2400)) {
    const connector = next.connectors.find(item => item.id === operation.connectorId);
    let status: SyncOperation['status'] = 'success';
    let message = '';
    let result = operation.result && structuredClone(operation.result);
    if (!connector?.enabled) { status = 'error'; message = 'Источник недоступен или отключен; изменения не применены'; }
    else if (operation.kind === 'connector') {
      status = connector.status === 'problem' ? 'error' : 'success';
      message = status === 'error' ? 'Демонстрационная ошибка чтения каталога. Состав групп не изменён' : 'Демонстрационное чтение каталога завершено. Правила применяются отдельно после проверки';
    } else if (result) {
      const target = nextGroups.find(group => group.id === result!.rule.targetId);
      const currentRule = next.rules.find(rule => rule.id === result!.rule.id);
      if (!target?.details || !currentRule || fingerprint(target) !== result.membershipBefore || connectorFingerprint(connector) !== result.connectorBefore || JSON.stringify(mockDirectory(employees)) !== result.directoryBefore) {
        status = 'error'; message = 'Исходные данные изменились во время операции. Изменения не применены; повторите проверку';
      } else {
        const additions = result.rows.filter(row => row.category === 'add');
        const removals = new Set(result.rows.filter(row => row.category === 'remove').map(row => row.employeeId));
        const members = target.details.members.filter(member => !removals.has(cloudMemberId(member)));
        for (const row of additions) {
          const employee = employees.find(item => item.id === row.employeeId)!;
          members.push({ id: employee.id, name: employee.name, email: employee.email, position: 'Назначение SSO', source: 'sso' });
        }
        const removedManager = target.details.members.some(member => removals.has(cloudMemberId(member)) && member.name === target.manager)
          && !members.some(member => member.name === target.manager);
        nextGroups = nextGroups.map(group => group.id === target.id ? { ...group, manager: removedManager ? '' : group.manager, count: members.length, details: { ...target.details!, members } } : group);
        const own = new Set(currentRule.managedIds);
        for (const row of additions) own.add(row.employeeId!);
        // A matching SSO membership can be shared only when another demo rule owns it.
        for (const employeeId of result.desiredIds) if (next.rules.some(rule => rule.id !== currentRule.id && rule.targetId === currentRule.targetId && rule.managedIds.includes(employeeId))) own.add(employeeId);
        const managedIds = [...own].filter(id => result!.desiredIds.includes(id));
        status = result.rows.some(row => row.category === 'error' || row.category === 'missing') ? 'partial' : 'success';
        message = status === 'partial' ? 'Применены разрешённые изменения. Записи с ошибками и без соответствия пропущены' : 'Изменения применены в прототипе';
        next = { ...next, rules: next.rules.map(rule => rule.id === currentRule.id ? { ...rule, managedIds, status: status === 'success' ? 'active' : 'error', updated: now } : rule) };
      }
    }
    if (result && status === 'error') result.rows = result.rows.map(row => row.category === 'add' || row.category === 'remove' ? { ...row, category: 'error', reason: message } : row);
    next = { ...next,
      rules: next.rules.map(rule => rule.id === operation.ruleId && status === 'error' ? { ...rule, status: 'error', updated: now } : rule),
      connectors: next.connectors.map(item => item.id === operation.connectorId ? { ...item, status: status === 'error' ? 'problem' : 'success', lastSuccess: status === 'success' ? now : item.lastSuccess } : item),
      operations: next.operations.map(item => item.id === operation.id ? { ...item, finished: now, status, result, message } : item),
    };
  }
  return { state: next, groups: nextGroups };
}

function validRule(value: unknown): value is Rule {
  const rule = value as Rule;
  return !!rule && ['id', 'name', 'connectorId', 'targetId'].every(key => typeof rule[key as keyof Rule] === 'string')
    && Object.hasOwn(targetTypes, rule.targetType) && rule.mode === 'mixed' && ['and', 'or'].includes(rule.logic)
    && ['active', 'ready', 'error', 'draft'].includes(rule.status) && Number.isFinite(rule.updated)
    && Array.isArray(rule.managedIds) && rule.managedIds.every(id => typeof id === 'string')
    && Array.isArray(rule.conditions) && rule.conditions.every(condition => condition && typeof condition.id === 'string'
      && ['group', 'attribute'].includes(condition.type) && ['eq', 'neq'].includes(condition.operator)
      && ['city', 'dept'].includes(condition.attribute) && typeof condition.value === 'string' && typeof condition.groupId === 'string');
}
function validResult(value: unknown): value is SyncResult {
  const result = value as SyncResult;
  return !!result && validRule(result.rule) && ['source', 'target', 'membershipBefore', 'connectorBefore', 'directoryBefore'].every(key => typeof result[key as keyof SyncResult] === 'string')
    && Number.isFinite(result.date) && Array.isArray(result.desiredIds) && result.desiredIds.every(id => typeof id === 'string')
    && Array.isArray(result.rows) && result.rows.every(row => row && Object.hasOwn(categoryLabels, row.category)
      && ['key', 'name', 'email', 'reason'].every(key => typeof row[key as keyof Change] === 'string') && (row.employeeId === undefined || typeof row.employeeId === 'string'));
}
export function loadSyncState(): SyncState {
  try {
    const value = JSON.parse(localStorage.getItem(SYNC_STORAGE) ?? 'null');
    if (value?.version !== 1 || !Array.isArray(value.connectors) || !Array.isArray(value.rules) || !Array.isArray(value.operations)) return createSyncState();
    // Whitelist connector fields; password/token text has no persisted representation.
    const defaults = emptyConnector();
    const connectors: Connector[] = value.connectors.map((item: Connector) => {
      if (!item || Object.keys(defaults).some(key => typeof item[key as keyof Connector] !== typeof defaults[key as keyof Connector] && key !== 'lastSuccess')
        || !['mts', 'local'].includes(item.type) || !['success', 'problem', 'never'].includes(item.status)
        || item.ldapVersion !== '3' || item.encryption !== 'none' || (item.lastSuccess !== null && !Number.isFinite(item.lastSuccess))
        || !Number.isFinite(item.tokenExpires) || !Array.isArray(item.groupIds) || item.groupIds.some(id => !directoryGroups.some(group => group.id === id))) throw new Error('Invalid connector');
      return Object.fromEntries(Object.keys(defaults).map(key => [key, item[key as keyof Connector]])) as Connector;
    });
    const rules: Rule[] = value.rules;
    const operations: SyncOperation[] = value.operations;
    if (rules.some(rule => !validRule(rule))) return createSyncState();
    if (operations.some(operation => !operation || typeof operation.id !== 'string' || typeof operation.connectorId !== 'string' || !Number.isFinite(operation.started)
      || !['connector', 'rule'].includes(operation.kind) || !['running', 'success', 'partial', 'error'].includes(operation.status)
      || (operation.kind === 'rule' && (!validResult(operation.result) || typeof operation.ruleId !== 'string')))) return createSyncState();
    for (const items of [connectors, rules, operations]) if (new Set(items.map(item => item.id)).size !== items.length) return createSyncState();
    return { version: 1, connectors, rules, operations };
  } catch { return createSyncState(); }
}
