// @ts-expect-error Native Node model tests require explicit extensions.
import { operationalModel, type MonitoringScenario } from './resource-model.ts';
// @ts-expect-error Native Node model tests require explicit extensions.
import { deriveOverview } from './overview-model.ts';
import type { OnPremSection } from '../../app/routes';
export type Severity = 'success' | 'warning' | 'error' | 'info' | 'default';
export const severityForOperation = (status: string): Severity => status === 'success' ? 'success' : ['failed', 'blocked'].includes(status) ? 'error' : status === 'partial' ? 'warning' : ['pending', 'running'].includes(status) ? 'info' : 'default';
export const productMeta: Record<string, { name: string; icon: string; destination: OnPremSection }> = {
 platform: { name: 'Платформа', icon: 'shield 2.svg', destination: 'solution' },
 monitor: { name: 'Мониторинг', icon: 'troubleshoot 2.svg', destination: 'logs' },
 wrc: { name: 'WRC-коннектор', icon: 'sync_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', destination: 'solution' },
 meet: { name: 'Встречи', icon: 'videocam 2.svg', destination: 'meetings-media' },
 chat: { name: 'Чаты', icon: 'forum 2.svg', destination: 'chats-settings' },
 boards: { name: 'Доски', icon: 'view_kanban_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', destination: 'boards-organizations' },
 drive: { name: 'Диск', icon: 'data_usage 2.svg', destination: 'drive-employees' },
 documents: { name: 'Документы', icon: 'docs_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', destination: 'documents-access' },
 mail: { name: 'Почта', icon: 'mail 2.svg', destination: 'mail-people' },
 calendar: { name: 'Календарь', icon: 'calendar_month_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', destination: 'calendar-resources' },
};
export function dashboardModel(snapshots: Readonly<Record<string, unknown>>, today: string, monitoringScenario: MonitoringScenario = 'normal') {
 const data = deriveOverview(snapshots, today);
 const latest = data.solution?.operations[0];
 const components = data.inventory?.services.map(service => {
   const unavailable = !data.inventory!.nodes.some(node => node.id === service.node && node.available);
   const failed = latest && !['pending','running'].includes(latest.status) && latest.results[service.id] === 'error';
   const state = data.solution!.states[service.id];
   const severity: Severity = unavailable || failed ? 'error' : state === 'on' ? 'success' : 'default';
   return { ...service, severity, label: unavailable ? 'Узел недоступен' : failed ? 'Ошибка проверки' : state === 'on' ? 'Запущен' : state === 'off' ? 'Остановлен' : 'Не подтверждено' };
 }) ?? [];
 const products = Object.entries(productMeta).flatMap(([id, meta]) => {
   if (['meet','chat','platform','monitor','wrc'].includes(id)) {
     const owned = components.filter(component => component.owners.includes(id));
     if (!owned.length) return [];
     const dependencies = new Set(owned.flatMap(component => component.dependsOn));
     const relevant = components.filter(component => owned.includes(component) || dependencies.has(component.id));
     const errors = relevant.filter(component => component.severity === 'error').length;
     const unknown = relevant.some(component => component.label === 'Не подтверждено');
     const allRunning = relevant.every(component => component.label === 'Запущен');
     return [{ id, ...meta, severity: (errors ? 'error' : unknown ? 'default' : data.aggregate?.state === 'running' ? 'info' : 'default') as Severity, label: errors ? 'Есть ошибки компонентов' : unknown ? 'Состояние не подтверждено' : data.aggregate?.state === 'running' ? 'Выполняется операция' : allRunning ? 'Компоненты запущены' : relevant.every(component => component.label === 'Остановлен') ? 'Компоненты остановлены' : 'Смешанное состояние компонентов', description: ['wrc','monitor'].includes(id) ? 'Управляемый компонент; готовность отдельно не проверена' : 'Готовность продукта отдельно не проверена', affected: errors }];
   }
   const product = data.products.find(product => product.id === id);
   if (!product?.installed) return [];
   return [{ id, ...meta, severity: (product.available ? 'success' : 'error') as Severity, label: product.available ? 'Администрирование доступно' : 'Администрирование недоступно', description: 'По конфигурации установленного продукта', affected: 0 }];
 });
 const issues = data.attention.map(item => {
   const component = components.find(component => component.id === item.id);
   const operation = data.operations.find(operation => operation.id === item.operationId);
   const license = data.licenses.find(license => `license-${license.id}` === item.id);
   const severity: Severity = component ? component.severity : operation ? severityForOperation(operation.status) : license ? license.dateState === 'expired' ? 'error' : 'warning' : item.id.startsWith('product-') ? 'error' : 'default';
   return { ...item, severity };
 });
 const monitoring = operationalModel(data.inventory, data.solution?.states, data.licenses, monitoringScenario);
 const distinctIssues = issues.filter(item => !(item.operationId && item.section === 'solution' && components.some(component => component.severity === 'error' && latest && latest.id === item.operationId && latest.serviceIds.includes(component.id) && ['error','unavailable'].includes(latest.results[component.id]) && data.attention.some(attention => attention.id === component.id))));
 const combinedIssues = [...distinctIssues.map(item=>({...item,source: item.operationId ? 'История операций' : item.id.startsWith('license-') ? 'Состояние лицензии' : 'Операционная модель',observedAt:data.operations.find(op=>op.id===item.operationId)?.date??null,serviceId:components.some(component=>component.id===item.id)?item.id:undefined})),...monitoring.issues];
 const rank: Record<Severity,number> = { error: 0, warning: 1, info: 2, default: 3, success: 4 };
 const priority = (item: typeof combinedIssues[number]) => components.some(component=>component.id===item.id&&component.severity==='error') ? 0 : item.operationId ? 1 : item.id.startsWith('capacity:') ? 2 : item.id.startsWith('license-') ? 3 : 4;
 combinedIssues.sort((a,b) => rank[a.severity] - rank[b.severity] || priority(a) - priority(b));
 const errors = components.filter(component => component.severity === 'error').length;
 const active = data.operations.filter(operation => ['pending','running'].includes(operation.status)).length;
 const overall = data.aggregate?.state;
 const productError = products.some(product => product.severity === 'error');
 const severity: Severity = overall === 'running' ? 'info' : errors ? 'error' : overall === 'unknown' || !overall ? 'default' : productError ? 'warning' : overall === 'partial' ? 'default' : 'default';
 const title = overall === 'running' ? 'Выполняется операция' : errors ? 'Требует внимания' : overall === 'unknown' || !overall ? 'Состояние не подтверждено' : productError ? 'Частично доступно' : overall === 'partial' ? 'Смешанное или неподтверждённое состояние' : overall === 'stopped' ? 'Решение остановлено' : 'Компоненты запущены';
 const progress = latest && ['pending','running'].includes(latest.status) ? { total: latest.serviceIds.length, completed: latest.serviceIds.filter(id => ['success','error','unavailable'].includes(latest.results[id])).length } : null;
 const distribution = ['success','partial','failed','blocked','running','pending','unknown'].map(status => ({status,count:data.operations.filter(operation => operation.status === status).length})).filter(item => item.count);
 return { ...data, components, tiles: products, issues: combinedIssues, monitoring, severity, title, progress, distribution, metrics: { installed: products.length, errors, active, hosts: data.registry ? new Set(data.registry.servers.map(server => server.host)).size : null }, latestKnown: data.operations[0]?.date };
}

export type DashboardData = ReturnType<typeof dashboardModel>;
