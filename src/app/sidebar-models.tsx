import { SpaceDashboardOutlined } from '@mui/icons-material';
import type { SidebarAction, SidebarButton, SidebarDestination, SidebarGroup, SidebarLink } from '../admin-ui/navigation';
import { cloudNavigation } from '../cloud/navigation';
import { unavailableProductLabel, unconfiguredExternalLabel } from '../cloud/product-administration';
import { cloudSidebarIcons as icons } from '../cloud/sidebar-icons';
import { accountActionIcon, onPremNavigation, type NavigationItem } from '../on-prem/navigation';
import { productAvailability, productNames, type InstallationScenario, type Product } from '../on-prem/product-admin-model';
import type { CloudSection, OnPremSection } from './routes';
import { NavigationIcon } from './sidebar-ui';

type NavigationTarget = Pick<SidebarLink, 'href' | 'onNavigate'> | Pick<SidebarButton, 'href' | 'onNavigate'>;
export type SidebarAddAction = Pick<SidebarAction, 'onClick' | 'disabled'>;

export function cloudSidebarGroups(organizationName: string, target: (section: CloudSection) => NavigationTarget,
  onNotice: (label: string) => void, addEmployee?: SidebarAddAction): SidebarGroup[] {
  return cloudNavigation.map(group => ({
    id: group.id,
    label: group.label ?? organizationName,
    items: group.items.map(item => {
      const row = { id: item.id, label: item.label, icon: <NavigationIcon src={item.icon} /> };
      if ('children' in item) return { ...row, trailingElement: { type: 'expand' }, items: item.children.map((child, index) => child.section
        ? { id: child.section, label: child.label, ...target(child.section) }
        : { id: `${item.id}-${index}`, label: child.label, description: unavailableProductLabel }) };
      if ('external' in item) {
        const trailingElement = { type: 'redirect' } as const;
        return item.href ? { ...row, href: item.href, description: 'Внешняя админ-панель', trailingElement }
          : { ...row, description: unconfiguredExternalLabel, trailingElement };
      }
      if ('unavailable' in item) return { ...row, description: item.unavailable };
      if ('notice' in item) return { ...row, onNavigate: () => onNotice(item.label) };
      return { ...row, ...target(item.section),
        trailingElement: item.section === 'employees' && addEmployee ? { type: 'action', ...addEmployee, label: 'Добавить сотрудника',
          icon: <NavigationIcon src={icons.addEmployee} size={24} /> } : undefined };
    }),
  }));
}

export function onPremSidebarGroups({ organizationName, lab, scenario, target, addAccount }: {
  organizationName: string;
  lab: boolean;
  scenario: InstallationScenario;
  target: (section: OnPremSection) => NavigationTarget;
  addAccount?: SidebarAddAction;
}): SidebarGroup[] {
  function destination(item: NavigationItem): SidebarDestination {
    const { id, label, icon, section } = item;
    return { id, label, icon: icon && <NavigationIcon src={icon} />, ...(section && target(section)),
      trailingElement: section === 'accounts' && addAccount ? { type: 'action', ...addAccount, label: 'Добавить аккаунт',
        icon: <NavigationIcon src={accountActionIcon} size={24} /> } : undefined };
  }

  return onPremNavigation.map(group => ({
    id: group.id,
    label: group.label ?? organizationName,
    items: [
      ...(lab && group.id === 'operations' ? [{ id: 'overview', label: 'Обзор системы', ...target('overview'),
        icon: <SpaceDashboardOutlined sx={{ fontSize: 16, color: 'text.secondary' }} /> }] : []),
      ...group.items.filter(item => !Object.hasOwn(productNames, item.id) || productAvailability(scenario, item.id as Product).installed)
        .map(item => item.children ? { id: item.id, label: item.label, icon: item.icon && <NavigationIcon src={item.icon} />,
          trailingElement: { type: 'expand' as const }, items: item.children.map(destination) } : destination(item)),
    ],
  }));
}

export function onPremSidebarItemId(section: OnPremSection): string {
  return section === 'servers' ? 'network' : section;
}
