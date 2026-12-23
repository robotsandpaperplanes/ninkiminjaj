import { useId, useState } from 'react';
import { Box, Button, Drawer, Paper, Stack, Typography, useMediaQuery, useTheme } from '@mui/material';
import { MenuOutlined, SpaceDashboardOutlined } from '@mui/icons-material';
import { NavigationIcon, standardSidebarWidth } from '../../app/sidebar-ui';
import { cloudNavigation, type CloudNavigationItem } from '../../cloud/navigation';
import { cloudSidebarIcons } from '../../cloud/sidebar-icons';
import { unavailableProductLabel, unconfiguredExternalLabel } from '../../cloud/product-administration';
import { accountActionIcon, navigationChevron, onPremNavigation, type NavigationItem } from '../../on-prem/navigation';
import { AdminSidebar, type AdminSidebarProps, type SidebarAction, type SidebarBranch, type SidebarDestination } from '../navigation';

type SidebarVariant = 'cloud' | 'server' | 'lab' | 'long';
type SidebarExampleProps = Pick<AdminSidebarProps, 'heading' | 'width' | 'showIcons'> & {
  variant: SidebarVariant;
  label?: string;
  peopleLabel?: string;
  initiallyExpanded?: boolean;
  showAddAction?: boolean;
  addActionDisabled?: boolean;
  onNavigate?: (id: string) => void;
  onToggle?: AdminSidebarProps['onToggle'];
  onAddClick?: (label: string) => void;
};

export function SidebarExample({ variant, heading = 'Демонстрационная организация', label = 'Разделы админ-панели',
  width, peopleLabel, initiallyExpanded = false, showIcons = true, showAddAction = true, addActionDisabled = false,
  onNavigate, onToggle, onAddClick }: SidebarExampleProps) {
  const cloud = variant === 'cloud';
  const lab = variant === 'lab' || variant === 'long';
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down('md'));
  const drawerId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(cloud ? 'employees' : lab ? 'overview' : 'certificates');
  const [expandedIds, setExpanded] = useState<readonly string[]>(initiallyExpanded ? ['meetings'] : []);
  const [notice, setNotice] = useState('');

  function destination(id: string, itemLabel: string, available: boolean): SidebarDestination {
    return available ? { id, label: itemLabel, href: `#${id}`, onNavigate: () => {
      setActive(id);
      setOpen(false);
      setNotice('');
      onNavigate?.(id);
    } } : { id, label: itemLabel };
  }

  function peopleAction(): SidebarAction | undefined {
    if (!showAddAction) return;
    const actionLabel = cloud ? 'Добавить сотрудника' : 'Добавить аккаунт';
    return {
      label: actionLabel,
      icon: <NavigationIcon src={cloud ? cloudSidebarIcons.addEmployee : accountActionIcon} size={24} />,
      disabled: addActionDisabled,
      onClick: () => {
        onAddClick?.(actionLabel);
        setNotice(`Выбрано действие «${actionLabel}»`);
      },
    };
  }

  function cloudItem(item: CloudNavigationItem): SidebarDestination | SidebarBranch<SidebarDestination> {
    const content = { id: item.id, label: item.label, icon: <NavigationIcon src={item.icon} /> };
    if ('children' in item) return { ...content, items: item.children.map((child, index) => child.section
      ? destination(child.section, child.label, true)
      : { ...destination(`${item.id}-${index}`, child.label, false), description: unavailableProductLabel }) };
    if ('external' in item) {
      const trailingIndicator = <NavigationIcon src={cloudSidebarIcons.external} size={24} />;
      return item.href ? { ...content, href: item.href, external: true, description: 'Внешняя админ-панель', trailingIndicator }
        : { ...content, description: unconfiguredExternalLabel, trailingIndicator };
    }
    if ('unavailable' in item) return { ...content, description: item.unavailable };
    if ('notice' in item) return { ...content, onNavigate: () => setNotice(`Раздел «${item.label}» пока недоступен.`) };
    return { ...destination(item.section, item.section === 'employees' ? peopleLabel ?? item.label : item.label, true), icon: content.icon,
      action: item.section === 'employees' ? peopleAction() : undefined };
  }

  function serverDestination(item: NavigationItem): SidebarDestination {
    return { ...destination(item.id, item.section === 'accounts' ? peopleLabel ?? item.label : item.label, item.section !== undefined),
      icon: item.icon && <NavigationIcon src={item.icon} />,
      action: item.section === 'accounts' ? peopleAction() : undefined };
  }

  const groups: AdminSidebarProps['groups'] = cloud ? cloudNavigation.map(group => ({
    id: group.id, label: group.label ?? heading, items: group.items.map(cloudItem),
  })) : onPremNavigation.map(group => ({
    id: group.id,
    label: group.label ?? heading,
    items: [
      ...(lab && group.id === 'operations' ? [{ ...destination('overview', 'Обзор системы', true),
        icon: <SpaceDashboardOutlined sx={{ fontSize: 16, color: 'text.secondary' }} /> }] : []),
      ...group.items.map(item => item.children ? { id: item.id, label: item.label,
        icon: item.icon && <NavigationIcon src={item.icon} />, items: item.children.map(serverDestination) } : serverDestination(item)),
    ],
  }));

  const sidebar = <AdminSidebar label={label} width={width ?? (cloud ? 'cloud' : lab ? 'lab' : 'standard')} showIcons={showIcons}
    groups={groups} activeId={active} expandedIds={expandedIds}
    renderBranchIndicator={expanded => <NavigationIcon src={cloud ? cloudSidebarIcons.chevron : navigationChevron} size={cloud ? 24 : 16} expanded={expanded} />}
    onToggle={(id, expanded) => {
      setExpanded(current => expanded ? [...current, id] : current.filter(value => value !== id));
      onToggle?.(id, expanded);
    }} />;
  const status = notice && <Typography role="status" variant="body2">{notice}</Typography>;

  return mobile ? <>
    <Button startIcon={<MenuOutlined />} aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? drawerId : undefined}
      onClick={() => setOpen(true)}>Открыть меню</Button>
    <Drawer open={open} onClose={() => setOpen(false)} slotProps={{ paper: {
      id: drawerId, role: 'dialog', 'aria-label': label, sx: { width: standardSidebarWidth, maxWidth: '100vw' },
    } }}>
      <Box sx={{ flex: 1, minHeight: 0 }}>{sidebar}</Box>
      {status && <Box sx={{ px: 3, py: 2, borderTop: 1, borderColor: 'divider' }}>{status}</Box>}
    </Drawer>
  </> : <Stack alignItems="flex-start" spacing={1}>
    <Paper variant="outlined" sx={{ display: 'flex', width: 'fit-content', maxWidth: '100%',
      height: variant === 'long' ? 280 : 'clamp(280px, 72vh, 640px)', overflow: 'hidden' }}>{sidebar}</Paper>
    {status}
  </Stack>;
}
