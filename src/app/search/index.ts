import { cloudNavigation, cloudNavigationLabels } from '../../cloud/navigation';
import { integrationCatalog } from '../../cloud/IntegrationsPage';
import type { Device } from '../../cloud/remaining-model';
import type { Group } from '../../data';
import { employeeSeed, type Employee } from '../../employee-data';
import { getDetails } from '../../group-model';
import { systemGroups } from '../../multi-model';
import { accountsAvailable } from '../../on-prem/accounts-model';
import { onPremNavigation } from '../../on-prem/navigation';
import { inventory, searchableResourceTabs } from '../../on-prem/product-admin-catalog';
import { isProductSection, productAvailability, productPages, type InstallationScenario } from '../../on-prem/product-admin-model';
import { rightEnabled, roleAdminRights, roleSections } from '../../role-catalog';
import { roleConfig } from '../../role-model';
import { adminState } from '../../role-states';
import { onPremLabels, routePath, type AdminRoute, type CloudSection, type OnPremSection } from '../routes';

export const searchCategories = {
  settings: 'Настройки',
  employees: 'Сотрудники',
  groups: 'Группы',
  roles: 'Роли',
  content: 'Контент',
} as const;

export type SearchResult = {
  category: keyof typeof searchCategories;
  title: string;
  description?: string;
  location: string;
  keywords?: readonly (string | undefined)[];
  route: AdminRoute;
  avatar?: string;
};

const cloudKeywords: Partial<Record<CloudSection, string[]>> = {
  organization: ['параметры организации', 'настройки по умолчанию'],
  employees: ['пользователи', 'аккаунты', 'учётные записи'],
  'multi-groups': ['функциональные группы', 'права по умолчанию'],
  roles: ['роли и полномочия', 'права доступа', 'RBAC', 'назначения'],
  audit: ['аудит', 'audit'],
  federations: ['федерация', 'межорганизационное взаимодействие'],
  api: ['API-ключи', 'webhooks', 'вебхук'],
  sso: ['единый вход', 'single sign-on', 'идентификация', 'синхронизация', 'LDAP', 'аутентификация'],
  integrations: ['каталог', 'календари', 'системы обучения', 'LMS', 'CRM'],
  devices: ['мои устройства', 'SIP', 'конференц-залы'],
  products: ['управление продуктами', 'каталог продуктов'],
  'chats-moderation': ['каналы', 'групповые чаты'],
};

const labKeywords: Partial<Record<OnPremSection, readonly string[]>> = {
  accounts: ['сотрудники', 'пользователи', 'учётные записи'],
  smtp: ['почтовый сервер', 'электронная почта'],
  servers: ['узлы', 'серверы', 'топология'],
  solution: ['службы', 'сервисы', 'запуск', 'перезапуск'],
  logs: ['журналы', 'логи', 'диагностика'],
  certificates: ['TLS', 'SSL'],
  license: ['лицензирование', 'тарифы'],
};

function employeeResult(employee: Readonly<Employee>, route: AdminRoute): SearchResult {
  return {
    category: 'employees',
    title: employee.name,
    description: employee.email,
    location: route.mode === 'cloud' ? 'Организация → Сотрудники' : 'Организация → Аккаунты',
    keywords: [employee.id],
    avatar: employee.avatar,
    route,
  };
}

function groupResult(group: Group, section: 'groups' | 'multi-groups' | 'roles'): SearchResult {
  const role = section === 'roles';
  const config = role ? roleConfig(group) : undefined;
  const system = group.systemGroup ? systemGroups[group.systemGroup] : undefined;
  const kind = system?.caption ?? (group.kind === 'admin' ? 'Админ организации' : group.kind === 'system' ? 'Системная' : role ? 'Роль' : 'Группа');
  const details = config ? getDetails(group) : undefined;
  const permissions = config && details ? [
    ...roleSections.flatMap(({ items }) => items.filter(right => rightEnabled(right, config, details.permissions)).map(right => right.label)),
    ...roleAdminRights.filter(right => adminState(right.key, config) === 'allow').map(right => right.label),
  ] : [];
  return {
    category: role ? 'roles' : 'groups',
    title: group.name,
    description: group.description || system?.description || kind,
    location: `Организация → ${cloudNavigationLabels[section]}`,
    keywords: [kind, ...permissions],
    route: { mode: 'cloud', section, id: group.id },
  };
}

export type CloudSearchSources = {
  employees: readonly Employee[];
  groups: readonly Group[];
  multiGroups: readonly Group[];
  roles: readonly Group[];
  devices: readonly Device[];
  canViewAudit: boolean;
};

export function cloudSearchIndex(sources: CloudSearchSources): SearchResult[] {
  const setting = (section: CloudSection, title: string, location: string, branch?: string): SearchResult => ({
    category: 'settings', title, location, keywords: [branch, ...(cloudKeywords[section] ?? [])],
    route: { mode: 'cloud', section },
  });
  const settings = cloudNavigation.flatMap(group => {
    const parent = group.label ?? 'Организация';
    return group.items.flatMap(item => {
      if ('section' in item && (item.section !== 'audit' || sources.canViewAudit)) return [setting(item.section, item.label, parent)];
      return 'children' in item ? item.children.flatMap(child => child.section
        ? [setting(child.section, child.label, `${parent} → ${item.label}`, item.label)] : []) : [];
    });
  });
  return [
    ...settings,
    setting('products', cloudNavigationLabels.products, 'Администрирование'),
    ...sources.employees.map(employee => ({
      ...employeeResult(employee, { mode: 'cloud', section: 'employees', id: employee.id }),
      keywords: [employee.id, employee.position, employee.department],
    })),
    ...sources.groups.map(group => groupResult(group, 'groups')),
    ...sources.multiGroups.map(group => groupResult(group, 'multi-groups')),
    ...sources.roles.map(role => groupResult(role, 'roles')),
    ...integrationCatalog.flatMap(({ name: category, items }) => items.map(([title, description]): SearchResult => ({
      category: 'content', title, description, location: `Интеграции → ${category}`,
      route: { mode: 'cloud', section: 'integrations', resourceId: title },
    }))),
    ...sources.devices.map(({ id, name, uri }): SearchResult => ({
      category: 'content', title: name, description: uri, location: 'Администрирование → Устройства',
      route: { mode: 'cloud', section: 'devices', resourceId: id },
    })),
  ];
}

export function labSearchIndex(installation: InstallationScenario, accountScenario: string): SearchResult[] {
  const mode = 'on-prem-lab';
  const settings = onPremNavigation.flatMap(group => {
    const parent = group.label ?? 'Организация';
    return group.items.flatMap(item => {
      if (item.section) return [{
        category: 'settings', title: item.label, location: parent,
        keywords: labKeywords[item.section],
        route: { mode, section: item.section },
      } satisfies SearchResult];
      return (item.children ?? []).flatMap(({ section, label }): SearchResult[] => {
        if (!section) return [];
        const product = isProductSection(section) ? productPages[section] : undefined;
        if (product) {
          const status = productAvailability(installation, product.product);
          if (!status.installed || !status.available) return [];
        }
        const location = `${parent} → ${item.label}`;
        const result: SearchResult = {
          category: 'settings', title: label, location, keywords: product?.tabs, route: { mode, section },
        };
        const tab = isProductSection(section) ? searchableResourceTabs[section] : undefined;
        if (!tab || !isProductSection(section)) return [result];
        return [result, ...inventory(section, tab).rows.map(([title, ...metadata]): SearchResult => ({
          category: 'content', title, description: metadata.join(' · '), location: `${item.label} → ${tab}`,
          route: { mode, section, resourceId: title },
        }))];
      });
    });
  });
  return [
    ...settings,
    { category: 'settings', title: onPremLabels.overview, location: 'Эксплуатация', route: { mode, section: 'overview' } },
    { category: 'settings', title: 'Вход через SSO', location: 'Безопасность → Регистрация и вход в систему',
      keywords: ['единый вход', 'single sign-on', 'аутентификация'], route: { mode, section: 'security' } },
    { category: 'settings', title: 'Внутренние IP', keywords: ['IP-адреса'], location: 'Серверы и сеть → Сетевые настройки', route: { mode, section: 'network', tab: 'ip' } },
    { category: 'settings', title: 'Доменные имена (FQDN)', location: 'Серверы и сеть → Сетевые настройки', route: { mode, section: 'network', tab: 'fqdn' } },
    { category: 'settings', title: 'История изменений', keywords: ['история операций'], location: 'Серверы и сеть → Сетевые настройки', route: { mode, section: 'network', tab: 'history' } },
    ...(accountsAvailable(accountScenario) ? employeeSeed.map(employee => employeeResult(employee, { mode, section: 'accounts', resourceId: employee.id })) : []),
  ];
}

export function quickAccess(index: readonly SearchResult[], mode: AdminRoute['mode']) {
  const sections: AdminRoute['section'][] = mode === 'cloud'
    ? ['employees', 'multi-groups', 'roles', 'security', 'integrations']
    : ['overview', 'accounts', 'security', 'servers', 'certificates'];
  return sections.flatMap(section => index.find(result => result.category === 'settings' && result.route.section === section) ?? []);
}

export function resultKey(result: SearchResult) {
  return `${routePath(result.route)}:${result.title}`;
}
