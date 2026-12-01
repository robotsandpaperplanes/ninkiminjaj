// @ts-expect-error Native Node model tests require an explicit TypeScript extension.
import { currentSnapshotReady, inventoryFor, solutionAggregate, actionNames } from '../solution-model.ts';
// @ts-expect-error Native Node model tests require an explicit TypeScript extension.
import { licenseProducts } from '../fixtures.ts';
// @ts-expect-error Native Node model tests require an explicit TypeScript extension.
import { productAvailability, productNames } from '../product-admin-model.ts';
import type { InstallationScenario, Product } from '../product-admin-model';
import type { State as SolutionState } from '../SolutionManagement';
import type { State as LicenseState } from '../License';
import type { State as CertificatesState } from '../Certificates';
import type { State as NetworkState } from '../Network';
import type { ServerRegistry } from '../servers-model';
import type { OnPremSection } from '../../app/routes';

export type OverviewOperation = { id: string; name: string; scope: string; status: string; date: string; time: number; section: 'solution' | 'network' | 'license' | 'certificates' };
export type AttentionItem = { id: string; text: string; section: OnPremSection; operationId?: string };
export const operationLabels: Record<string, string> = { pending: 'Ожидает', running: 'Выполняется', success: 'Успешно', partial: 'Частично выполнено', failed: 'Ошибка', blocked: 'Заблокировано', unknown: 'Результат не подтверждён' };
export const aggregateLabels = { running: 'Выполняется операция', operating: 'Компоненты запущены', stopped: 'Компоненты остановлены', partial: 'Смешанное или неподтверждённое состояние', unknown: 'Состояние не подтверждено' };
export function recordTime(date: string, started = 0) {
  if (started > 0) return started;
  const parts = date.match(/(\d{2})\.(\d{2})\.(\d{4}),?\s+(\d{2}):(\d{2})/);
  return parts ? Date.parse(`${parts[3]}-${parts[2]}-${parts[1]}T${parts[4]}:${parts[5]}:00+03:00`) : 0;
}
export function licenseDateState(until: string, today: string) {
  const match = until.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (!match) return 'unknown';
  const day = `${match[3]}-${match[2]}-${match[1]}`;
  if (day < today) return 'expired';
  return Date.parse(day) - Date.parse(today) <= 30 * 86400000 ? 'expiring' : 'dated';
}
export function deriveOverview(snapshots: Readonly<Record<string, unknown>>, today: string) {
  const solution = snapshots['mts-link-on-prem-solution-v1'] as SolutionState | undefined;
  const registry = snapshots['mts-link-on-prem-servers-v1'] as ServerRegistry | undefined;
  const network = snapshots['mts-link-on-prem-network-v1'] as NetworkState | undefined;
  const license = snapshots['mts-link-on-prem-license-v1'] as LicenseState | undefined;
  const certificates = snapshots['mts-link-on-prem-certificates-v1'] as CertificatesState | undefined;
  const installation = snapshots['mts-link-on-prem-product-installation-v1'] as { scenario: InstallationScenario } | undefined;
  const inventory = solution ? inventoryFor(solution.scenario) : undefined;
  const latest = solution?.operations[0] ?? null;
  const aggregate = solution && inventory ? solutionAggregate(inventory, solution.states, latest) : undefined;
  const operations: OverviewOperation[] = (solution?.operations ?? []).map(op => ({ id: op.id, name: actionNames[op.action], scope: op.targetLabel, status: op.status, date: op.date, time: recordTime(op.date, op.started), section: 'solution' }));
  for (const [section, state] of [['network', network], ['license', license], ['certificates', certificates]] as const) {
    const records = new Map((state?.history ?? []).map(op => [op.id, op]));
    if (state?.operation) records.set(state.operation.id, state.operation);
    records.forEach(op => operations.push({ id: op.id, name: op.summary, scope: `Целей: ${op.nodes.length}`, status: op.status, date: op.date, time: recordTime(op.date, op.started), section }));
  }
  operations.sort((a, b) => b.time - a.time || a.id.localeCompare(b.id));
  const attention: AttentionItem[] = [];
  if (solution && inventory) {
    inventory.services.forEach(service => {
      const available = inventory.nodes.some(node => node.id === service.node && node.available);
      if (!available || !['on', 'off'].includes(solution.states[service.id])) attention.push({ id: service.id, text: `${service.name}: ${!available ? 'узел недоступен' : 'состояние не подтверждено'}`, section: 'solution' });
    });
  }
  for (const section of ['solution', 'network', 'license', 'certificates'] as const) {
    const op = operations.find(op => op.section === section);
    if (op && ['partial', 'failed', 'blocked', 'unknown'].includes(op.status)) attention.push({ id: op.id, text: `${op.name}: ${operationLabels[op.status]}`, section, operationId: op.id });
  }
  const readiness = solution && inventory && currentSnapshotReady(latest, inventory, solution.states) ? 'verified'
    : latest?.scope === 'solution' && latest.action === 'off' && ['pending', 'running'].includes(latest.status) ? 'preparing'
    : latest?.scope === 'solution' && latest.action === 'off' || aggregate?.state === 'stopped' ? 'incomplete' : 'not-prepared';
  const licenses = license ? licenseProducts.map(product => ({ ...product, ...license.current[product.id], dateState: licenseDateState(license.current[product.id].until, today) })) : [];
  licenses.filter(item => item.dateState === 'expired' || item.dateState === 'expiring').forEach(item => attention.push({ id: `license-${item.id}`, text: `${item.name}: ${item.dateState === 'expired' ? 'срок лицензии истёк' : 'срок лицензии истекает'} ${item.until}`, section: 'license' }));
  const products = installation ? (Object.keys(productNames) as Product[]).map(id => ({ id, name: productNames[id], ...productAvailability(installation.scenario, id) })) : [];
  products.filter(product => product.installed && !product.available).forEach(product => attention.push({ id: `product-${product.id}`, text: `${product.name}: администрирование недоступно`, section: ({ boards: 'boards-organizations', mail: 'mail-settings', calendar: 'calendar-resources', drive: 'drive-employees', documents: 'documents-access' } as const)[product.id] }));
  return { solution, inventory, aggregate, operations, attention, readiness, licenses, certificates, registry, network, products };
}
