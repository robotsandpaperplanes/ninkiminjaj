// @ts-expect-error Native Node model tests require an explicit TypeScript extension.
import { createFeatureModel, demoUsers, featureKey, featureSeed, type FeatureDefinition, type FeatureState } from './product-features-model.ts';
// @ts-expect-error Native Node model tests require an explicit TypeScript extension.
export { demoUsers, featureSeed, featureValue, scopeLabel, stateLabel } from './product-features-model.ts';
// Artificial test capabilities only; HTML identifiers are not an approved Chats inventory.
export const demoFeatures: FeatureDefinition[] = [
  { id: 'demo-chats-a', name: 'Демонстрационная функция А', scopes: ['organization'] },
  { id: 'demo-chats-b', name: 'Демонстрационная функция Б', scopes: ['organization', 'user'] },
];
export const { featureError, applyFeature } = createFeatureModel(demoFeatures, true);
// Discard unsupported/cross-product entries from a saved demo working copy.
export function restoreChats(value: FeatureState): FeatureState {
  if (!value || !['unconfigured', 'demo', 'failure'].includes(value.scenario) || !value.values || typeof value.values !== 'object' || !Array.isArray(value.history)) return featureSeed();
  const valid = (key: string, enabled: unknown) => {
    const [feature, scope, user, ...extra] = key.split('|');
    return !extra.length && typeof enabled === 'boolean' && (scope === 'organization' || scope === 'user') &&
      demoFeatures.some(item => item.id === feature && item.scopes.includes(scope)) &&
      (scope === 'organization' ? user === '' : demoUsers.some(item => item.id === user));
  };
  return { version: 1, scenario: value.scenario,
    values: Object.fromEntries(Object.entries(value.values).filter(([key, enabled]) => valid(key, enabled))),
    history: value.history.filter(item => item && typeof item.id === 'string' && typeof item.date === 'string' && typeof item.initiator === 'string' && typeof item.actual === 'boolean' && ['success', 'error'].includes(item.result) && valid(featureKey(item), item.enabled)).slice(0, 100),
  };
}
