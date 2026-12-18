import { useEffect, useState } from 'react';
import { Box, Collapse, List, ListItemButton, ListItemIcon, ListItemText, Tooltip } from '@mui/material';
import type { CloudSection } from '../app/routes';
import { NavigationIcon, SidebarSectionHeading, sidebarIconSx, sidebarNavWithoutScrollbarSx, sidebarRowSx } from '../app/sidebar-ui';
import { typographyRoles } from '../design-system/tokens/typography';
import { cloudNavigation, type CloudNavigationItem } from './navigation';
import { unavailableProductLabel, unconfiguredExternalLabel } from './product-administration';
import { cloudSidebarIcons as icons } from './sidebar-icons';

type Props = {
  organizationName: string;
  activeSection?: CloudSection;
  onNavigate: (section: CloudSection) => void;
  onNotice: (label: string) => void;
};

const rowSx = { ...sidebarRowSx, pr: 3, width: '100%', textAlign: 'left' } as const;
const trailingRowSx = { ...rowSx, pr: 1, '& > .MuiListItemText-root': { mr: 2 } } as const;
const itemTextProps = { sx: { my: 0 }, primaryTypographyProps: typographyRoles.navigationItem } as const;

function SidebarItemContent({ item }: { item: CloudNavigationItem }) {
  return <>
    <ListItemIcon sx={sidebarIconSx}><NavigationIcon src={item.icon} /></ListItemIcon>
    <ListItemText primary={item.label} {...itemTextProps} />
  </>;
}

function ProductBranch({ item, activeSection, onNavigate }: Pick<Props, 'activeSection' | 'onNavigate'> & {
  item: Extract<CloudNavigationItem, { children: readonly unknown[] }>;
}) {
  const hasActiveChild = item.children.some(child => child.section !== undefined && child.section === activeSection);
  const [expanded, setExpanded] = useState(hasActiveChild);
  useEffect(() => { if (hasActiveChild) setExpanded(true); }, [hasActiveChild]);
  const id = `cloud-sidebar-${item.id}`;
  const toggleSx = item.id === 'meetings' ? { ...trailingRowSx, minHeight: 32, py: 0 } : trailingRowSx;

  return <>
    <ListItemButton component="button" type="button" id={`${id}-toggle`} sx={toggleSx}
      aria-expanded={expanded} aria-controls={`${id}-children`} selected={hasActiveChild && !expanded}
      onClick={() => setExpanded(current => !current)}>
      <SidebarItemContent item={item} />
      <NavigationIcon src={icons.chevron} size={24} expanded={expanded} />
    </ListItemButton>
    <Collapse in={expanded} timeout="auto">
      <List disablePadding id={`${id}-children`} aria-labelledby={`${id}-toggle`}>
        {item.children.map(({ label, section }) => {
          const current = section !== undefined && section === activeSection;
          const row = <ListItemButton component="button" type="button" sx={{ ...rowSx, pl: 7 }}
            selected={current} aria-current={current ? 'page' : undefined}
            aria-description={section ? undefined : unavailableProductLabel}
            onClick={section ? () => onNavigate(section) : undefined}>
            <ListItemText primary={label} {...itemTextProps} />
          </ListItemButton>;
          return <li key={label}>{section ? row : <Tooltip title={unavailableProductLabel} describeChild disableInteractive>{row}</Tooltip>}</li>;
        })}
      </List>
    </Collapse>
  </>;
}

function SidebarItem({ item, activeSection, onNavigate, onNotice }: Pick<Props, 'activeSection' | 'onNavigate' | 'onNotice'> & { item: CloudNavigationItem }) {
  if ('children' in item) return <ProductBranch item={item} activeSection={activeSection} onNavigate={onNavigate} />;
  if ('external' in item && item.href) {
    return <ListItemButton component="a" href={item.href} sx={trailingRowSx} aria-description="Внешняя админ-панель">
      <SidebarItemContent item={item} />
      <NavigationIcon src={icons.external} size={24} />
    </ListItemButton>;
  }

  const unavailable = 'external' in item ? unconfiguredExternalLabel : 'unavailable' in item ? item.unavailable : undefined;
  const employees = 'section' in item && item.section === 'employees';
  const selected = 'section' in item && item.section === activeSection;
  const onClick = 'section' in item ? () => onNavigate(item.section) : 'notice' in item ? () => onNotice(item.label) : undefined;
  const row = <ListItemButton component="button" type="button" sx={employees || 'external' in item ? trailingRowSx : rowSx}
    selected={selected} aria-current={selected ? 'page' : undefined} aria-description={unavailable}
    onClick={onClick}>
    <SidebarItemContent item={item} />
    {'external' in item && <NavigationIcon src={icons.external} size={24} />}
    {employees && <NavigationIcon src={icons.addEmployee} size={24} />}
  </ListItemButton>;

  return unavailable ? <Tooltip title={unavailable} describeChild disableInteractive>{row}</Tooltip> : row;
}

export default function CloudSidebar({ organizationName, activeSection, onNavigate, onNotice }: Props) {
  return <Box component="nav" aria-label="Разделы админ-панели" sx={{
    ...sidebarNavWithoutScrollbarSx, pt: 0, '& > section > .MuiDivider-root': { mb: .875 },
  }}>
    {cloudNavigation.map((group, index) => {
      const headingId = `cloud-sidebar-${group.id}`;
      return <Box component="section" key={group.id} aria-labelledby={headingId}>
        <SidebarSectionHeading id={headingId} label={group.label ?? organizationName} first={index === 0} divider={group.divider} />
        <List disablePadding>
          {group.items.map(item => <li key={item.id}>
            <SidebarItem item={item} activeSection={activeSection} onNavigate={onNavigate} onNotice={onNotice} />
          </li>)}
        </List>
      </Box>;
    })}
  </Box>;
}
