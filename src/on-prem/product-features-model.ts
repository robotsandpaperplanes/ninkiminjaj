// Synthetic feature engine. Production catalogues, scopes and precedence require approved contracts.
const dateLabel = (time: number) => new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', dateStyle: 'short', timeStyle: 'short' }).format(time);
export type FeatureScope = 'organization' | 'user';
export const scopeLabel = (scope: FeatureScope) => scope === 'organization' ? 'Организация' : 'Пользователь';
export const stateLabel = (value: boolean) => value ? 'Включена' : 'Отключена';
export const demoUsers = [{ id: 'demo-user-01', email: 'user01@example.test', name: 'Демо-пользователь 01' }, { id: 'demo-user-02', email: 'user02@example.test', name: 'Демо-пользователь 02' }];
export type FeatureCommand = { feature: string; scope: FeatureScope; user: string; enabled: boolean };
export type FeatureRecord = FeatureCommand & { id: string; date: string; initiator: string; result: 'success' | 'error'; actual: boolean };
export type FeatureState = { version: 1; scenario: 'unconfigured' | 'demo' | 'failure'; values: Record<string, boolean>; history: FeatureRecord[] };
export const featureSeed = (): FeatureState => ({ version: 1, scenario: 'unconfigured', values: {}, history: [] });
export const featureKey = (c: FeatureCommand) => `${c.feature}|${c.scope}|${c.scope === 'user' ? c.user : ''}`;
export const featureValue = (state: FeatureState, c: FeatureCommand): boolean => state.values[featureKey(c)] ?? (c.scope === 'user' ? state.values[`${c.feature}|organization|`] ?? false : false);
export type FeatureDefinition = { id: string; name: string; scopes: FeatureScope[] };

export function createFeatureModel(catalogue: FeatureDefinition[], strict = false) {
  function featureError(state: FeatureState, c: FeatureCommand) {
    if (strict && (!c || typeof c.enabled !== 'boolean' || typeof c.user !== 'string' || (c.scope === 'organization' && c.user !== ''))) return 'Заполните корректно все параметры изменения.';
    const feature = state.scenario !== 'unconfigured' && catalogue.find(item => item.id === c.feature);
    if (!feature) return 'Функция отсутствует в поддерживаемой конфигурации.';
    if (!feature.scopes.includes(c.scope)) return 'Выбранная область не поддерживается функцией.';
    if (c.scope === 'user' && !demoUsers.some(user => user.id === c.user)) return 'Выберите существующего пользователя с однозначным идентификатором.';
    if (featureValue(state, c) === c.enabled) return 'Состояние не изменилось. Повторная команда не требуется.';
    return '';
  }
  function applyFeature(state: FeatureState, c: FeatureCommand, now = Date.now()): FeatureState {
    if (featureError(state, c)) return state;
    const result: FeatureRecord['result'] = state.scenario === 'failure' ? 'error' : 'success';
    const command = { ...c, user: c.scope === 'user' ? c.user : '' };
    return { ...state, values: result === 'success' ? { ...state.values, [featureKey(command)]: c.enabled } : state.values, history: [{ ...command, id: crypto.randomUUID(), date: dateLabel(now), initiator: 'Демо-администратор', result, actual: result === 'success' ? c.enabled : featureValue(state, c) }, ...state.history].slice(0, 100) };
  }

  return { featureError, applyFeature };
}

// Current means the latest successful command for exactly this feature/scope/target.
// Failed attempts never supersede a successful record or assert effective precedence.
export function featureRecordStatus(state: FeatureState, record: FeatureRecord) {
  if (record.result !== 'success') return 'Не применена';
  return state.history.find(item => item.result === 'success' && featureKey(item) === featureKey(record))?.id === record.id ? 'Актуальная' : 'Архивная';
}
