export type Scope = 'solution' | 'product' | 'vm';
export type Action = 'on' | 'off' | 'restart';
export type ServiceState = 'on' | 'off' | 'unknown';
export type ItemResult = 'pending' | 'running' | 'success' | 'error' | 'unavailable';
export type SolutionStatus = 'pending' | 'running' | 'success' | 'partial' | 'failed' | 'blocked';
export type Scenario = 'distributed' | 'aio' | 'reduced' | 'dedicated' | 'shared' | 'partial' | 'failed' | 'verification' | 'unavailable' | 'restart' | 'recovery';

export type Service = { id: string; name: string; owners: string[]; node: string; dependsOn: string[]; infrastructure?: boolean };
export type Inventory = { services: Service[]; nodes: { id: string; name: string; available: boolean }[]; products: { id: string; name: string }[] };
export type Plan = { scope: Scope; target: string; action: Action; services: Service[]; nodes: string[]; dependencies: Service[]; blockers: string[]; reason?: string };
export type Check = { id: string; label: string; status: 'success' | 'error' | 'unverified'; detail: string };
export type SolutionOperation = {
  id: string; date: string; started: number; scope: Scope; target: string; targetLabel: string; action: Action;
  status: SolutionStatus; serviceIds: string[]; nodeIds: string[]; results: Record<string, ItemResult>;
  intended: Record<string, ItemResult>; checks: Check[]; scenario: Scenario; initiator: string;
};

export const productNames: Record<string, string> = {
  meet: 'Встречи', chat: 'Чаты', platform: 'Платформа', boards: 'Доски', monitor: 'Мониторинг',
  disk: 'Диск / Документы', mail: 'Почта / Календарь', wrc: 'WRC-коннектор',
};
export const actionNames: Record<Action, string> = { on: 'Включить', off: 'Выключить', restart: 'Перезапустить' };
export const scopeNames: Record<Scope, string> = { solution: 'Всё решение', product: 'Продукт / компонент', vm: 'Узел (ВМ)' };

export function inventoryFor(scenario: Scenario): Inventory {
  const aio = scenario === 'aio';
  const place = (node: string) => aio ? 'all-in-one-01' : scenario === 'distributed' && ['database-01', 'broker-01', 'storage-01'].includes(node) ? 'infra-01' : node;
  let services: Service[] = [
    { id: 'db', name: 'Управляемая БД', owners: [], node: place('database-01'), dependsOn: [], infrastructure: true },
    { id: 'broker', name: 'Брокер сообщений', owners: [], node: place('broker-01'), dependsOn: [], infrastructure: true },
    { id: 'storage', name: 'Файловое хранилище', owners: [], node: place('storage-01'), dependsOn: [], infrastructure: true },
    { id: 'meet-web', name: 'Встречи · Web', owners: ['meet'], node: place('web-01'), dependsOn: ['db', 'storage'] },
    { id: 'meet-media', name: 'Встречи · Media', owners: ['meet'], node: place('media-01'), dependsOn: ['meet-web', 'broker'] },
    { id: 'chat', name: 'Чаты · сервис', owners: ['chat'], node: place('gateway-01'), dependsOn: ['db', 'broker', 'gateway-chat'] },
    { id: 'platform', name: 'Платформа · сервис', owners: ['platform'], node: place('gateway-02'), dependsOn: ['db', 'gateway-platform'] },
    { id: 'gateway-chat', name: 'Шлюз Чатов', owners: ['chat'], node: place('gateway-01'), dependsOn: ['db'] },
    { id: 'gateway-platform', name: 'Шлюз Платформы', owners: ['platform'], node: place('gateway-02'), dependsOn: ['db'] },
    { id: 'boards', name: 'Доски · Web', owners: ['boards'], node: place('boards-01'), dependsOn: ['db', 'storage'] },
    { id: 'monitor', name: 'Мониторинг · сбор метрик', owners: ['monitor'], node: place('monitor-01'), dependsOn: ['db'] },
    { id: 'disk', name: 'Диск / Документы · сервис', owners: ['disk'], node: place('disk-01'), dependsOn: ['db', 'storage', 'platform'] },
    { id: 'mail', name: 'Почта / Календарь · сервис', owners: ['mail'], node: place('mail-01'), dependsOn: ['db', 'broker', 'platform'] },
    { id: 'wrc', name: 'WRC-коннектор', owners: ['wrc'], node: place('wrc-01'), dependsOn: ['meet-web', 'broker'] },
  ];
  if (scenario === 'reduced') services = services.filter(service => ['db', 'broker', 'storage', 'meet-web', 'platform', 'gateway-platform', 'disk', 'mail'].includes(service.id));
  if (scenario === 'shared') {
    services = services.filter(service => !['gateway-chat', 'gateway-platform'].includes(service.id));
    services.push({ id: 'gateway-shared', name: 'Общий шлюз Чатов и Платформы', owners: ['chat', 'platform'], node: place('gateway-01'), dependsOn: ['db'] });
    services = services.map(service => ['chat', 'platform'].includes(service.id) ? { ...service, dependsOn: service.dependsOn.filter(id => !id.startsWith('gateway-')).concat('gateway-shared') } : service);
  }
  const nodeIds = [...new Set(services.map(service => service.node))];
  const unavailable = scenario === 'unavailable' ? 'media-01' : '';
  return {
    services,
    nodes: nodeIds.map(id => ({ id, name: id, available: id !== unavailable })),
    products: Object.entries(productNames).filter(([id]) => services.some(service => service.owners.includes(id))).map(([id, name]) => ({ id, name })),
  };
}

export function initialServiceStates(inventory: Inventory, scenario: Scenario): Record<string, ServiceState> {
  return Object.fromEntries(inventory.services.map(service => [service.id, scenario === 'recovery' ? 'off' : 'on']));
}

export function buildPlan(inventory: Inventory, states: Record<string, ServiceState>, scope: Scope, target: string, action: Action): Plan {
  const services = scope === 'solution' ? inventory.services : scope === 'vm'
    ? inventory.services.filter(service => service.node === target)
    : target.startsWith('service:') ? inventory.services.filter(service => service.id === target.slice(8))
      : inventory.services.filter(service => service.owners.includes(target));
  const ids = new Set(services.map(service => service.id));
  const nodes = [...new Set(services.map(service => service.node))];
  const dependencies = inventory.services.filter(service => services.some(item => item.dependsOn.includes(service.id)) && !ids.has(service.id));
  const blockers: string[] = [];
  if (!services.length) blockers.push('Выберите установленный и поддерживаемый объект.');
  if (scope !== 'solution') for (const node of nodes) if (!inventory.nodes.find(item => item.id === node)?.available) blockers.push(`Узел ${node} недоступен. Фактическое состояние сервисов не подтверждено.`);
  if (action === 'off' && scope !== 'solution') {
    for (const service of services) {
      const outsideOwners = service.owners.filter(owner => service.owners.length > 1 && (scope !== 'product' || target.startsWith('service:') || owner !== target) && inventory.services.some(item => !ids.has(item.id) && item.owners.includes(owner) && states[item.id] === 'on'));
      for (const owner of outsideOwners) blockers.push(`${service.name} используется работающим продуктом «${productNames[owner]}».`);
      for (const dependent of inventory.services.filter(item => !ids.has(item.id) && item.dependsOn.includes(service.id) && states[item.id] === 'on')) blockers.push(`${service.name} требуется работающему сервису «${dependent.name}».`);
    }
  }
  const current = services.map(service => states[service.id]);
  if (services.length && action === 'off' && current.every(value => value === 'off')) blockers.push('Все выбранные сервисы уже остановлены.');
  if (services.length && action === 'on' && current.every(value => value === 'on')) blockers.push('Все выбранные сервисы уже работают.');
  if (services.length && action === 'restart' && current.some(value => value !== 'on')) blockers.push('Перезапуск доступен только для работающих сервисов. Для остановленных сервисов выберите «Включить».');
  if (scope !== 'solution' && action !== 'off') for (const dependency of dependencies) if (states[dependency.id] !== 'on') blockers.push(`Сначала требуется готовность зависимости «${dependency.name}».`);
  return { scope, target, action, services, nodes, dependencies, blockers: [...new Set(blockers)], reason: blockers.length && scope !== 'solution' && action === 'off' ? 'Выберите «Всё решение» → «Выключить» для согласованной остановки зависимостей.' : undefined };
}

export function targetLabel(inventory: Inventory, scope: Scope, target: string): string {
  if (scope === 'solution') return 'Всё решение';
  if (scope === 'vm') return target;
  if (target.startsWith('service:')) return inventory.services.find(service => service.id === target.slice(8))?.name ?? target;
  return productNames[target] ?? target;
}

export function newOperation(plan: Plan, inventory: Inventory, scenario: Scenario, now: number): SolutionOperation {
  const ordered: Service[] = [];
  const seen = new Set<string>();
  const selected = new Map(plan.services.map(service => [service.id, service]));
  function visit(service: Service) {
    if (seen.has(service.id)) return;
    seen.add(service.id);
    service.dependsOn.forEach(id => { const dependency = selected.get(id); if (dependency) visit(dependency); });
    ordered.push(service);
  }
  plan.services.forEach(visit);
  if (plan.action === 'off') ordered.reverse();
  const intended = Object.fromEntries(ordered.map(service => [service.id, !inventory.nodes.find(node => node.id === service.node)?.available ? 'unavailable' : scenario === 'failed' || scenario === 'partial' && service.id === 'meet-media' ? 'error' : 'success'])) as Record<string, ItemResult>;
  return {
    id: `SOL-${globalThis.crypto?.randomUUID?.() ?? `${now}-${Math.random().toString(36).slice(2)}`}`,
    date: new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Moscow' }).format(now),
    started: now, scope: plan.scope, target: plan.target, targetLabel: targetLabel(inventory, plan.scope, plan.target), action: plan.action,
    status: 'pending', serviceIds: ordered.map(service => service.id), nodeIds: plan.nodes, results: {}, intended,
    checks: [], scenario, initiator: 'Администратор коробки',
  };
}

export function operationChecks(op: SolutionOperation, inventory: Inventory, results: Record<string, ItemResult>): Check[] {
  const checks: Check[] = op.serviceIds.map(id => {
    const service = inventory.services.find(item => item.id === id);
    const result = results[id];
    return { id: `service:${id}`, label: `${service?.name ?? id}: ${op.action === 'off' ? 'остановка и подтверждение' : 'готовность к обслуживанию'}`,
      status: result === 'success' ? 'success' : result === 'error' ? 'error' : 'unverified',
      detail: result === 'success' ? 'Подтверждено в демонстрации' : result === 'error' ? 'Проверка завершилась ошибкой' : 'Узел недоступен или проверка не завершена' };
  });
  if (op.scope === 'solution' && op.action === 'off') {
    for (const [id, label] of [['db', 'Согласованность управляемой БД'], ['broker', 'Очереди брокера обработаны'], ['storage', 'Запись в хранилище завершена']] as const) {
      if (!op.serviceIds.includes(id)) continue;
      const result = results[id];
      // The verification scenario models a consistency failure independently of service shutdown.
      const verificationFailed = op.scenario === 'verification' && id === 'db' && result === 'success';
      checks.push({ id: `consistency:${id}`, label, status: verificationFailed || result === 'error' ? 'error' : result === 'success' ? 'success' : 'unverified', detail: verificationFailed ? 'Проверка согласованности завершилась ошибкой в демонстрации' : result === 'success' ? 'Подтверждено в демонстрации' : 'Подтверждения нет' });
    }
  }
  return checks;
}

export function advanceOperation(op: SolutionOperation, inventory: Inventory, now: number): SolutionOperation {
  if (op.status !== 'pending' && op.status !== 'running') return op;
  const elapsed = now - op.started;
  if (elapsed < 400) return op;
  const results: Record<string, ItemResult> = {};
  op.serviceIds.forEach((id, index) => { results[id] = elapsed >= 800 * (index + 1) ? op.intended[id] : elapsed >= 800 * index ? 'running' : 'pending'; });
  const complete = elapsed >= 800 * op.serviceIds.length + 500;
  if (!complete) return { ...op, status: 'running', results };
  const checks = operationChecks(op, inventory, results);
  const successes = Object.values(results).filter(value => value === 'success').length;
  const status: SolutionStatus = checks.every(check => check.status === 'success') ? 'success' : successes ? 'partial' : 'failed';
  return { ...op, status, results, checks };
}

export function applyOperationStates(states: Record<string, ServiceState>, op: SolutionOperation): Record<string, ServiceState> {
  if (op.status === 'pending' || op.status === 'running' || op.status === 'blocked') return states;
  const next = { ...states };
  for (const id of op.serviceIds) next[id] = op.results[id] === 'success' ? op.action === 'off' ? 'off' : 'on' : 'unknown';
  return next;
}

export function snapshotReady(op: SolutionOperation | null, inventory: Inventory): boolean {
  if (!op || op.scope !== 'solution' || op.action !== 'off' || op.status !== 'success' ||
    op.serviceIds.length !== inventory.services.length || op.checks.some(check => check.status !== 'success')) return false;
  return inventory.services.every(service => op.serviceIds.includes(service.id) && op.results[service.id] === 'success' &&
    inventory.nodes.some(node => node.id === service.node && node.available) &&
    op.checks.some(check => check.id === `service:${service.id}` && check.status === 'success') &&
    (!['db', 'broker', 'storage'].includes(service.id) || op.checks.some(check => check.id === `consistency:${service.id}` && check.status === 'success')));
}

export type SolutionAggregate = { state: 'running' | 'operating' | 'stopped' | 'partial' | 'unknown'; on: number; off: number; unknown: number; unavailable: string[] };
export function solutionAggregate(inventory: Inventory, states: Record<string, ServiceState>, latest: SolutionOperation | null): SolutionAggregate {
  const on = inventory.services.filter(service => states[service.id] === 'on').length;
  const off = inventory.services.filter(service => states[service.id] === 'off').length;
  const unknown = inventory.services.length - on - off;
  const unavailable = inventory.services.filter(service => !inventory.nodes.some(node => node.id === service.node && node.available)).map(service => service.name);
  const state = latest?.status === 'pending' || latest?.status === 'running' ? 'running'
    : !inventory.services.length || unknown === inventory.services.length ? 'unknown'
      : unknown || unavailable.length || on && off ? 'partial' : on === inventory.services.length ? 'operating' : 'stopped';
  return { state, on, off, unknown, unavailable };
}

export function currentSnapshotReady(op: SolutionOperation | null, inventory: Inventory, states: Record<string, ServiceState>): boolean {
  return snapshotReady(op, inventory) && inventory.services.every(service => states[service.id] === 'off');
}
