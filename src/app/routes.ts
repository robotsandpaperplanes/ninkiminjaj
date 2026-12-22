// @ts-expect-error Native Node model tests require an explicit TypeScript extension.
import { designSystemEnabled } from '../design-system/environment.ts';
// @ts-expect-error Native Node model tests require an explicit TypeScript extension.
import { productPages, type ProductSection } from '../on-prem/product-admin-model.ts';
export const remainingCloudLabels = { branding: 'Брендирование', certificate: 'Сертификат', analytics: 'Аналитика', 'paid-events': 'Платные мероприятия', integrations: 'Интеграции', devices: 'Устройства', siem: 'SIEM', dlp: 'DLP' } as const;
export const collaborationCloudLabels = { teams: 'Команды', 'chats-moderation': 'Модерирование' } as const;
export type RemainingCloudSection = keyof typeof remainingCloudLabels;
export type CloudSection = RemainingCloudSection | keyof typeof collaborationCloudLabels | 'federations' | 'organization' | 'employees' | 'groups' | 'multi-groups' | 'roles' | 'api' | 'security' | 'sso' | 'monitoring' | 'audit' | 'products';
export type OnPremSection = ProductSection | 'overview' | 'branding' | 'accounts' | 'security' | 'servers' | 'smtp' | 'certificates' | 'license' | 'network' | 'solution' | 'logs' | 'meetings-media' | 'meetings-settings' | 'chats-settings';
export type NetworkTab = 'ip' | 'fqdn' | 'history';
export type GroupDefaultsTab = 'permissions' | 'settings' | 'products';
export type AdminRoute = (
  | { mode: 'cloud'; section: CloudSection; id?: string; groupTab?: GroupDefaultsTab; actorId?: string }
  | { mode: 'on-prem' | 'on-prem-lab'; section: OnPremSection; tab?: NetworkTab }) & { page?: 'design-system' | 'components'; resourceId?: string };

function supportsResource(mode: AdminRoute['mode'], section: AdminRoute['section']) {
  return mode === 'cloud' ? section === 'devices' || section === 'integrations'
    : mode === 'on-prem-lab' && (section === 'accounts' || section === 'drive-shared' || section === 'documents-templates');
}

export const onPremLabels: Record<OnPremSection, string> = { ...Object.fromEntries(Object.entries(productPages).map(([key, page]) => [key, page.title])) as Record<ProductSection, string>, overview: 'Обзор системы', branding: 'Брендирование', accounts: 'Аккаунты', security: 'Безопасность', servers: 'Серверы и сеть', smtp: 'Настройки SMTP', certificates: 'Сертификаты', license: 'Лицензия', network: 'Сетевые настройки', solution: 'Управление решением', logs: 'Логи и диагностика', 'meetings-media': 'ВКС и медиа', 'meetings-settings': 'Управление функциональностью', 'chats-settings': 'Управление функциональностью' };
export function storedValue(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}
export function defaultCloudRoute(): AdminRoute {
  const section = storedValue('mts-link-admin-active-section');
  const version = storedValue('mts-link-groups-active-version');
  return { mode: 'cloud', section: section === 'federations' || section === 'organization' || section === 'employees' || section === 'api' || section === 'security' || section === 'sso' || section === 'monitoring' || section === 'audit' || section === 'products' || (section !== null && (Object.hasOwn(remainingCloudLabels, section) || Object.hasOwn(collaborationCloudLabels, section))) ? section as CloudSection : version === '3' ? 'roles' : version === '2' ? 'multi-groups' : 'groups' };
}
export function parseRoute(pathname: string, search = '', hash = '', internal = designSystemEnabled, origin?: AdminRoute): AdminRoute | null {
  if (pathname === '/design-system' || pathname === '/design-system/') {
    return internal ? { ...(origin ?? defaultCloudRoute()), page: 'design-system' } : null;
  }
  if (pathname === '/components' || pathname === '/components/') {
    return { ...(origin ?? defaultCloudRoute()), page: 'components' };
  }
  const parts = pathname.split('/').filter(Boolean);
  if (!parts.length) return hash === '#employees' || hash === '#api' ? { mode: 'cloud', section: hash.slice(1) as 'employees' | 'api' } : defaultCloudRoute();
  if (parts[0] === 'cloud') {
    if (parts.length === 1) return defaultCloudRoute();
    const section = parts[1] as CloudSection;
    if (!['federations', 'organization', 'employees', 'groups', 'multi-groups', 'roles', 'api', 'security', 'sso', 'monitoring', 'audit', 'products', ...Object.keys(remainingCloudLabels), ...Object.keys(collaborationCloudLabels)].includes(section)) return null;
    if (parts.length > 3 || (parts.length === 3 && !['employees', 'groups', 'multi-groups', 'roles', 'monitoring'].includes(section))) return null;
    const params = new URLSearchParams(search);
    const tab = params.get('tab');
    const actorId = section === 'audit' ? params.get('actor') : null;
    const resourceId = supportsResource('cloud', section) ? params.get('resource') : null;
    const groupTab = section === 'multi-groups' && parts[2] && (tab === 'permissions' || tab === 'settings' || tab === 'products') ? tab : undefined;
    try { return { mode: 'cloud', section, ...(parts[2] ? { id: decodeURIComponent(parts[2]) } : {}), ...(groupTab ? { groupTab } : {}), ...(actorId ? { actorId } : {}), ...(resourceId ? { resourceId } : {}) }; } catch { return null; }
  }
  if (parts[0] === 'on-prem' || parts[0] === 'on-prem-lab') {
    const section = (parts[1] || 'certificates') as OnPremSection;
    if (parts.length > 2 || !Object.hasOwn(onPremLabels, section) || section === 'overview' && parts[0] !== 'on-prem-lab') return null;
    const params = new URLSearchParams(search);
    const tab = params.get('tab');
    const resourceId = supportsResource(parts[0], section) ? params.get('resource') : null;
    return { mode: parts[0], section, ...(section === 'network' ? { tab: tab === 'fqdn' || tab === 'history' ? tab : 'ip' } : {}), ...(resourceId ? { resourceId } : {}) };
  }
  return null;
}
export function routePath(route: AdminRoute): string {
  if (route.page) return '/' + route.page;
  const resource = route.resourceId && supportsResource(route.mode, route.section) ? '?resource=' + encodeURIComponent(route.resourceId) : '';
  if (route.mode === 'cloud') return '/cloud/' + route.section + (route.id ? '/' + encodeURIComponent(route.id) : '') +
    (route.section === 'multi-groups' && route.id && route.groupTab ? '?tab=' + route.groupTab : '') +
    (route.section === 'audit' && route.actorId ? '?actor=' + encodeURIComponent(route.actorId) : '') + resource;
  return '/' + route.mode + '/' + route.section + (route.section === 'network' && route.tab && route.tab !== 'ip' ? '?tab=' + route.tab : '') + resource;
}
export function locationRoute(): AdminRoute | null {
  if (typeof location === 'undefined') return null;
  const componentPath = /^\/components\/?$/.test(location.pathname);
  const saved = typeof history === 'undefined' ? undefined
    : componentPath ? history.state?.componentsOrigin : history.state?.designSystemOrigin;
  const originUrl = typeof saved === 'string' ? saved.split('?') : undefined;
  const origin = originUrl ? parseRoute(originUrl[0], originUrl[1]) ?? undefined : undefined;
  return parseRoute(location.pathname || '/', location.search || '', location.hash || '', designSystemEnabled, origin);
}
export function initialRoute(): AdminRoute {
  return locationRoute() ?? defaultCloudRoute();
}
export function rememberedRoute(mode: AdminRoute['mode']): AdminRoute {
  const saved = storedValue('mts-link-admin-last-' + mode);
  if (saved) {
    const [path, query] = saved.split('?');
    const route = parseRoute(path, query);
    if (route?.mode === mode && !route.page) return route;
  }
  return mode === 'cloud' ? defaultCloudRoute() : { mode, section: 'certificates' };
}

// Preserve corresponding sections between server variants; otherwise use the destination's default.
export function switchModeRoute(current: AdminRoute, mode: AdminRoute['mode']): AdminRoute {
  if (current.mode !== 'cloud' && mode !== 'cloud') {
    if (current.section === 'overview' && mode === 'on-prem') return { mode, section: 'certificates' };
    return { ...current, mode, page: undefined, resourceId: undefined };
  }
  if (current.mode === 'cloud' && current.section === 'employees' && mode !== 'cloud') return { mode, section: 'accounts' };
  if (current.mode === 'cloud' && mode !== 'cloud' && Object.hasOwn(onPremLabels, current.section)) {
    return { mode, section: current.section as OnPremSection };
  }
  if (mode === 'cloud' && current.mode !== 'cloud' && ['accounts', 'overview'].includes(current.section)) {
    return current.section === 'accounts' ? { mode, section: 'employees' } : rememberedRoute(mode);
  }
  if (mode === 'cloud' && current.mode !== 'cloud' && ['branding', 'security'].includes(current.section)) {
    return { mode, section: current.section as CloudSection };
  }
  return rememberedRoute(mode);
}
