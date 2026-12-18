import { productNavigation } from '../app/product-navigation';
import { collaborationCloudLabels, remainingCloudLabels, type CloudSection } from '../app/routes';
import { products, productsTitle, unavailableProductLabel } from './product-administration';
import { cloudSidebarIcons as icons } from './sidebar-icons';

export const cloudNavigationLabels: Record<CloudSection, string> = {
  ...remainingCloudLabels,
  ...collaborationCloudLabels,
  organization: 'Организация', employees: 'Сотрудники', groups: 'Группы (сейчас)',
  'multi-groups': 'Группы (мульти)', roles: 'Роли', federations: 'Федерации',
  audit: 'Журнал событий', monitoring: 'Мониторинг', security: 'Безопасность',
  api: 'API и вебхуки', sso: 'SSO', products: productsTitle,
};

type NavigationChild = { label: string; section?: Exclude<CloudSection, 'products'> };
type Destination =
  | { section: Exclude<CloudSection, 'products'> }
  | { external: true; href?: string }
  | { children: readonly NavigationChild[] }
  | { unavailable: string }
  | { notice: true };
export type CloudNavigationItem = { id: string; label: string; icon: string } & Destination;
type NavigationGroup = { id: string; label?: string; divider?: false; items: readonly CloudNavigationItem[] };

const unavailableSectionLabel = 'Раздел пока недоступен';

function item(section: Exclude<CloudSection, 'products'>, icon: string): CloudNavigationItem {
  return { id: section, section, label: cloudNavigationLabels[section], icon };
}

export const cloudNavigation: readonly NavigationGroup[] = [
  { id: 'organization', items: [
    item('organization', icons.organization),
    item('employees', icons.employees),
    item('groups', icons.groups),
    item('multi-groups', icons.groups),
    item('roles', icons.groups),
    item('teams', icons.teams),
    { id: 'domains', label: 'Домены', icon: icons.domains, unavailable: unavailableSectionLabel },
    item('federations', icons.federations),
    item('branding', icons.branding),
  ] },
  { id: 'management', label: 'Управление', items: [
    item('audit', icons.audit),
    item('monitoring', icons.monitoring),
    item('security', icons.security),
    item('integrations', icons.integrations),
  ] },
  { id: 'billing', label: 'Счета и платные функции', items: [
    { id: 'tariffs', label: 'Тарифы', icon: icons.tariffs, notice: true },
    item('paid-events', icons.paidEvents),
    item('certificate', icons.certificate),
  ] },
  { id: 'administration', label: 'Администрирование', divider: false, items: [
    item('analytics', icons.analytics),
    item('devices', icons.devices),
    item('api', icons.api),
    item('sso', icons.sso),
    item('siem', icons.siem),
    item('dlp', icons.dlp),
  ] },
  { id: 'products', label: productsTitle, items: products.map(({ id, administration }) => {
    const product = { id, icon: icons[id], label: id === 'meetings' ? 'Встречи и мероприятия' : productNavigation[id].label };
    if (administration.kind === 'integrated') {
      return { ...product, children: [{ section: administration.section, label: cloudNavigationLabels[administration.section] }] };
    }
    if (administration.kind === 'external') return { ...product, external: true, href: administration.href };
    if (id === 'meetings') return { ...product, children: ['ВКС и медиа', 'Записи встреч', 'Настройки встреч'].map(label => ({ label })) };
    return { ...product, unavailable: unavailableProductLabel };
  }) },
];
