import { SpaceDashboardOutlined } from '@mui/icons-material';
import { typographyRoles } from '../design-system/tokens/typography';
import { useProductInstallation } from './ProductInstallation';
import { productAvailability, type Product } from './product-admin-model';
import { useLayoutEffect, useRef, useState } from 'react';
import { Box, Collapse, List, ListItemButton, ListItemIcon, ListItemText } from '@mui/material';
import type { OnPremSection } from '../app/routes';
import { NavigationIcon, SidebarSectionHeading, sidebarIconSx, sidebarNavSx, sidebarNavWithoutScrollbarSx, sidebarRowSx } from '../app/sidebar-ui';
import { accountActionIcon, navigationChevron, onPremNavigation, type NavigationItem } from './navigation';

type Props = {
  lab?: boolean;
  organizationName: string;
  activeSection: OnPremSection;
  onNavigate: (section: OnPremSection) => void;
};

export default function OnPremSidebar({ organizationName, activeSection, onNavigate, lab = false }: Props) {
  const prefix = lab ? 'mts-link-on-prem-lab-sidebar-' : 'mts-link-on-prem-sidebar-';
  const { scenario } = useProductInstallation();
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
    try { const saved = JSON.parse(sessionStorage.getItem(prefix + 'expanded-v1') || 'null'); if (saved && typeof saved === 'object' && Object.values(saved).every(value => typeof value === 'boolean')) return saved; } catch { /* Keep navigation usable without browser storage. */ }
    return Object.fromEntries(onPremNavigation.flatMap(group => group.items).filter(item => item.children).map(item => [item.id, item.children!.some(child => child.section === activeSection)]));
  });
  const scrollRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => { try { if (scrollRef.current) scrollRef.current.scrollTop = Number(sessionStorage.getItem(prefix + 'scroll-v1') || 0); } catch { /* Storage is optional. */ } }, []);
  function toggle(id: string) {
    setExpanded(previous => { const next = { ...previous, [id]: !previous[id] }; try { sessionStorage.setItem(prefix + 'expanded-v1', JSON.stringify(next)); } catch { /* Storage is optional. */ } return next; });
  }

  function destination(item: NavigationItem, nested = false) {
    const selected = item.section !== undefined && (item.section === activeSection || item.section === 'servers' && activeSection === 'network');
    return <ListItemButton key={item.id} component="button" type="button" disabled={!item.section}
      selected={selected} aria-current={selected ? 'page' : undefined}
      onClick={() => { if (item.section) onNavigate(item.section); }}
      sx={{ ...sidebarRowSx, width: '100%', textAlign: 'left', ...(nested ? { pl: 7 } : {}) }}>
      {item.id === 'overview' && <ListItemIcon sx={{ ...sidebarIconSx, color: 'text.secondary' }}><SpaceDashboardOutlined sx={{ fontSize: 16 }} /></ListItemIcon>}
      {!nested && item.icon && <ListItemIcon sx={sidebarIconSx}><NavigationIcon src={item.icon} /></ListItemIcon>}
      <ListItemText primary={item.label} sx={{ my: 0 }} primaryTypographyProps={typographyRoles.navigationItem} />
      {item.id === 'accounts' && <NavigationIcon src={accountActionIcon} size={24} />}
    </ListItemButton>;
  }

  return <Box component="nav" ref={scrollRef} onScroll={event => { try { sessionStorage.setItem(prefix + 'scroll-v1', String(event.currentTarget.scrollTop)); } catch { /* Storage is optional. */ } }} aria-label="Разделы админ-панели" data-on-prem-sidebar sx={lab ? sidebarNavWithoutScrollbarSx : sidebarNavSx}>
    {onPremNavigation.map((section, index) => <Box key={section.id}>
      <SidebarSectionHeading label={section.label ?? organizationName} first={index === 0} />
      <List disablePadding>
        {(lab && section.id === 'operations' ? [{ id: 'overview', label: 'Обзор системы', section: 'overview' as const }, ...section.items] : section.items).filter(item => !['boards', 'mail', 'calendar', 'drive', 'documents'].includes(item.id) || productAvailability(scenario, item.id as Product).installed).map(item => item.children ? <Box key={item.id}>
          <ListItemButton component="button" type="button" id={`on-prem-${item.id}-toggle`}
            aria-expanded={!!expanded[item.id]} aria-controls={`on-prem-${item.id}-children`}
            onClick={() => toggle(item.id)}
            sx={{ ...sidebarRowSx, width: '100%', textAlign: 'left' }}>
            <ListItemIcon sx={sidebarIconSx}>{item.icon && <NavigationIcon src={item.icon} />}</ListItemIcon>
            <ListItemText primary={item.label} sx={{ my: 0 }} primaryTypographyProps={typographyRoles.navigationItem} />
            <NavigationIcon src={navigationChevron} expanded={!!expanded[item.id]} />
          </ListItemButton>
          <Collapse in={!!expanded[item.id]} timeout="auto">
            <List disablePadding id={`on-prem-${item.id}-children`} aria-labelledby={`on-prem-${item.id}-toggle`}>
              {item.children.map(child => destination(child, true))}
            </List>
          </Collapse>
        </Box> : destination(item))}
      </List>
    </Box>)}
  </Box>;
}
