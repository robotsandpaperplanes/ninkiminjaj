import { useId, useState } from 'react';
import { Box, Button, Drawer, Paper, Stack, Typography, useMediaQuery, useTheme } from '@mui/material';
import { MenuOutlined } from '@mui/icons-material';
import { NavigationIcon, standardSidebarWidth } from '../../app/sidebar-ui';
import { cloudSidebarGroups, onPremSidebarGroups, onPremSidebarItemId } from '../../app/sidebar-models';
import { cloudSidebarIcons } from '../../cloud/sidebar-icons';
import { navigationChevron } from '../../on-prem/navigation';
import { AdminSidebar, type AdminSidebarProps, type SidebarTrailingElement } from '../navigation';

type SidebarVariant = 'cloud' | 'server' | 'lab' | 'long';
type SidebarExampleProps = Pick<AdminSidebarProps, 'heading' | 'width' | 'showIcons'> & {
  variant: SidebarVariant;
  label?: string;
  peopleLabel?: string;
  initiallyExpanded?: boolean;
  trailingElement?: SidebarTrailingElement['type'];
  warningLabel?: string;
  addActionDisabled?: boolean;
  onNavigate?: (id: string) => void;
  onToggle?: AdminSidebarProps['onToggle'];
  onAddClick?: (label: string) => void;
};

export function SidebarExample({ variant, heading = 'Демонстрационная организация', label = 'Разделы админ-панели',
  width, peopleLabel, initiallyExpanded = false, showIcons = true, trailingElement = 'action',
  warningLabel = 'Требуется внимание', addActionDisabled = false,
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

  function target(id: string) {
    return { href: `#${id}`, onNavigate: () => {
      setActive(id);
      setOpen(false);
      setNotice('');
      onNavigate?.(id);
    } };
  }

  const peopleId = cloud ? 'employees' : 'accounts';
  const actionLabel = cloud ? 'Добавить сотрудника' : 'Добавить аккаунт';
  const addAction = trailingElement === 'action' ? { disabled: addActionDisabled,
    onClick: () => { onAddClick?.(actionLabel); setNotice(`Выбрано действие «${actionLabel}»`); } } : undefined;
  const baseGroups = cloud ? cloudSidebarGroups(heading, target, label => setNotice(`Раздел «${label}» пока недоступен.`), addAction)
    : onPremSidebarGroups({ organizationName: heading, lab, scenario: 'full', addAccount: addAction,
      target: section => target(onPremSidebarItemId(section)) });
  const groups: AdminSidebarProps['groups'] = baseGroups.map(group => ({
    ...group,
    items: group.items.map(item => {
      if (item.id !== peopleId || 'items' in item) return item;
      const label = peopleLabel ?? item.label;
      if (trailingElement === 'expand') return {
        id: `${peopleId}-expand`, label, icon: item.icon, trailingElement: { type: 'expand' },
        items: [{ id: peopleId, label: cloud ? 'Список сотрудников' : 'Список аккаунтов', ...target(peopleId) }],
      };
      return { ...item, label,
        trailingElement: trailingElement === 'warning' ? { type: 'warning', label: warningLabel.trim() || 'Требуется внимание' }
          : trailingElement === 'action' ? item.trailingElement : { type: trailingElement },
      };
    }),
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
