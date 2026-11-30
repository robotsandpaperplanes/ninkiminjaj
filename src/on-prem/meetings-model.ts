// Synthetic Meetings configuration only. No production inventory or restart API is implied.
export type MediaConfig = { quality: string; ips: string[] };
export type MediaScenario = 'success' | 'dual' | 'partial' | 'unavailable' | 'reduced';
export const profiles = ['180p', '270p', '360p', '540p', '720p'];
export const supportedProfiles = (scenario: MediaScenario) => scenario === 'reduced' ? profiles.slice(0, 3) : profiles;
export const mediaNodes = ['odin-demo-01', 'odin-demo-02'];
export type NodeResult = 'success' | 'error' | 'unavailable';
export type MediaOperation = { id: string; started: number; date: string; scenario: MediaScenario; target: MediaConfig; kind: 'quality' | 'ips' | 'restore'; status: 'running' | 'success' | 'partial'; results: Record<string, NodeResult> };
export type MediaState = { version: 1; scenario: MediaScenario; dualSupported: boolean; previousConfirmed: MediaConfig | null; confirmed: MediaConfig; nodes: Record<string, MediaConfig>; operations: MediaOperation[] };
export const dateLabel = (time: number) => new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', dateStyle: 'short', timeStyle: 'short' }).format(time);
export function mediaSeed(scenario: MediaScenario = 'success'): MediaState {
  const confirmed = { quality: '360p', ips: ['192.0.2.10'] };
  return { version: 1, scenario, dualSupported: scenario === 'dual', previousConfirmed: null, confirmed, nodes: Object.fromEntries(mediaNodes.map(id => [id, structuredClone(confirmed)])), operations: [] };
}
export function validExternalIp(value: string) {
  // The demo installation supports canonical IPv4 literals; no hostnames or ports.
  return /^(0|[1-9]\d{0,2})(\.(0|[1-9]\d{0,2})){3}$/.test(value) && value.split('.').every(part => Number(part) <= 255);
}
export function mediaError(state: MediaState, target: MediaConfig, kind: MediaOperation['kind']): string {
  if (state.operations.some(op => op.status === 'running')) return 'Дождитесь завершения операции.';
  if (kind !== 'restore' && state.operations[0]?.status === 'partial') return 'Сначала восстановите последнюю подтверждённую конфигурацию.';
  if (kind === 'quality' && JSON.stringify(target.ips) !== JSON.stringify(state.confirmed.ips)) return 'Изменение профиля не должно менять внешние IP.';
  if (kind === 'ips' && target.quality !== state.confirmed.quality) return 'Изменение адресов не должно менять профиль качества.';
  if (kind === 'restore' && JSON.stringify(target) !== JSON.stringify(state.confirmed)) return 'Восстановление доступно только к последней подтверждённой конфигурации.';
  if (!supportedProfiles(state.scenario).includes(target.quality)) return 'Профиль не поддерживается конфигурацией.';
  if (!target.ips.length || target.ips.length > (state.dualSupported ? 2 : 1) || !target.ips.every(validExternalIp)) return 'Укажите допустимые IPv4-адреса без порта. Режим должен поддерживаться инсталляцией.';
  if (new Set(target.ips).size !== target.ips.length) return 'Внешние IP должны различаться.';
  if (kind !== 'restore' && JSON.stringify(target) === JSON.stringify(state.confirmed)) return 'Настройки не изменились. Повторное применение не требуется.';
  return '';
}
export function startMedia(state: MediaState, target: MediaConfig, kind: MediaOperation['kind'], now = Date.now()): MediaState {
  if (mediaError(state, target, kind)) return state;
  const op: MediaOperation = { id: crypto.randomUUID(), started: now, date: dateLabel(now), scenario: state.scenario, target: structuredClone(target), kind, status: 'running', results: {} };
  return { ...state, operations: [op, ...state.operations].slice(0, 50) };
}
export function finishMedia(state: MediaState, now = Date.now()): MediaState {
  const op = state.operations[0];
  if (!op || op.status !== 'running' || now - op.started < 2400) return state;
  const results = Object.fromEntries(mediaNodes.map((id, i) => [id, i === 1 && op.scenario === 'partial' ? 'error' : i === 1 && op.scenario === 'unavailable' ? 'unavailable' : 'success'])) as Record<string, NodeResult>;
  const success = Object.values(results).every(value => value === 'success');
  const nodes = { ...state.nodes };
  for (const id of mediaNodes) if (results[id] === 'success') nodes[id] = structuredClone(op.target);
  return { ...state, nodes, previousConfirmed: success ? structuredClone(state.confirmed) : state.previousConfirmed, confirmed: success ? structuredClone(op.target) : state.confirmed, operations: [{ ...op, results, status: success ? 'success' : 'partial' }, ...state.operations.slice(1)] };
}
// @ts-expect-error Native Node model tests require an explicit TypeScript extension.
export { demoUsers, featureSeed, featureKey, featureValue, scopeLabel, stateLabel } from './product-features-model.ts';
export type { FeatureScope, FeatureCommand, FeatureRecord, FeatureState } from './product-features-model.ts';
// @ts-expect-error Native Node model tests require an explicit TypeScript extension.
import { createFeatureModel, type FeatureScope } from './product-features-model.ts';
// Deliberately artificial identifiers: HTML examples do not establish production support.
export const demoFeatures: { id: string; name: string; scopes: FeatureScope[] }[] = [
  { id: 'demo-meetings-a', name: 'Демонстрационная функция А', scopes: ['organization'] },
  { id: 'demo-meetings-b', name: 'Демонстрационная функция Б', scopes: ['organization', 'user'] },
];
export const { featureError, applyFeature } = createFeatureModel(demoFeatures);
