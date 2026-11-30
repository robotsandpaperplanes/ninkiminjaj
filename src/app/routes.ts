// @ts-expect-error Native Node model tests require an explicit TypeScript extension.
import { designSystemEnabled } from '../design-system/environment.ts';
// @ts-expect-error Native Node model tests require an explicit TypeScript extension.
import { productPages, type ProductSection } from '../on-prem/product-admin-model.ts';
export const remainingCloudLabels = { branding: 'Брендирование', certificate: 'Сертификат', analytics: 'Аналитика', 'paid-events': 'Платные мероприятия', integrations: 'Интеграции', devices: 'Устройства', siem: 'SIEM', dlp: 'DLP' } as const;
export type RemainingCloudSection = keyof typeof remainingCloudLabels;
export type CloudSection = RemainingCloudSection | 'federations' | 'organization' | 'employees' | 'groups' | 'multi-groups' | 'roles' | 'api' | 'security' | 'sso' | 'monitoring';
export type OnPremSection = ProductSection | 'branding' | 'accounts' | 'security' | 'servers' | 'smtp' | 'certificates' | 'license' | 'network' | 'solution' | 'logs' | 'meetings-media' | 'meetings-settings' | 'chats-settings';
export type NetworkTab = 'ip' | 'fqdn' | 'history';
export type GroupDefaultsTab = 'permissions' | 'settings' | 'products';
export type AdminRoute = (
  | { mode: 'cloud'; section: CloudSection; id?: string; groupTab?: GroupDefaultsTab }
  | { mode: 'on-prem'; section: OnPremSection; tab?: NetworkTab }) & { page?: 'design-system' };

export const onPremLabels: Record<OnPremSection, string> = { ...Object.fromEntries(Object.entries(productPages).map(([key, page]) => [key, page.title])) as Record<ProductSection, string>, branding: 'Брендирование', accounts: 'Аккаунты', security: 'Безопасность', servers: 'Серверы и сеть', smtp: 'Настройки SMTP', certificates: 'Сертификаты', license: 'Лицензия', network: 'Сетевые настройки', solution: 'Управление решением', logs: 'Логи и диагностика', 'meetings-media': 'ВКС и медиа', 'meetings-settings': 'Управление функциональностью', 'chats-settings': 'Управление функциональностью' };
export function storedValue(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}
export function defaultCloudRoute(): AdminRoute {
  const section = storedValue('mts-link-admin-active-section');
  const version = storedValue('mts-link-groups-active-version');
  return { mode: 'cloud', section: section === 'federations' || section === 'organization' || section === 'employees' || section === 'api' || section === 'security' || section === 'sso' || section === 'monitoring' || (section !== null && Object.hasOwn(remainingCloudLabels, section)) ? section as CloudSection : version === '3' ? 'roles' : version === '2' ? 'multi-groups' : 'groups' };
}
export function parseRoute(pathname: string, search = '', hash = '', internal = designSystemEnabled, origin?: AdminRoute): AdminRoute | null {
  if (pathname === '/design-system' || pathname === '/design-system/') {
    return internal ? { ...(origin ?? defaultCloudRoute()), page: 'design-system' } : null;
  }
  const parts = pathname.split('/').filter(Boolean);
  if (!parts.length) return hash === '#employees' || hash === '#api' ? { mode: 'cloud', section: hash.slice(1) as 'employees' | 'api' } : defaultCloudRoute();
  if (parts[0] === 'cloud') {
    if (parts.length === 1) return defaultCloudRoute();
    const section = parts[1] as CloudSection;
    if (!['federations', 'organization', 'employees', 'groups', 'multi-groups', 'roles', 'api', 'security', 'sso', 'monitoring', ...Object.keys(remainingCloudLabels)].includes(section)) return null;
    if (parts.length > 3 || (parts.length === 3 && !['groups', 'multi-groups', 'roles', 'monitoring'].includes(section))) return null;
    const tab = new URLSearchParams(search).get('tab');
    const groupTab = section === 'multi-groups' && parts[2] && (tab === 'permissions' || tab === 'settings' || tab === 'products') ? tab : undefined;
    try { return { mode: 'cloud', section, ...(parts[2] ? { id: decodeURIComponent(parts[2]) } : {}), ...(groupTab ? { groupTab } : {}) }; } catch { return null; }
  }
  if (parts[0] === 'on-prem') {
    const section = (parts[1] || 'certificates') as OnPremSection;
    if (parts.length > 2 || !Object.hasOwn(onPremLabels, section)) return null;
    const tab = new URLSearchParams(search).get('tab');
    return { mode: 'on-prem', section, ...(section === 'network' ? { tab: tab === 'fqdn' || tab === 'history' ? tab : 'ip' } : {}) };
  }
  return null;
}
export function routePath(route: AdminRoute): string {
  if (route.page === 'design-system') return '/design-system';
  if (route.mode === 'cloud') return '/cloud/' + route.section + (route.id ? '/' + encodeURIComponent(route.id) : '') +
    (route.section === 'multi-groups' && route.id && route.groupTab ? '?tab=' + route.groupTab : '');
  return '/on-prem/' + route.section + (route.section === 'network' && route.tab && route.tab !== 'ip' ? '?tab=' + route.tab : '');
}
export function locationRoute(): AdminRoute | null {
  if (typeof location === 'undefined') return null;
  const saved = typeof history === 'undefined' ? undefined : history.state?.designSystemOrigin;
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
