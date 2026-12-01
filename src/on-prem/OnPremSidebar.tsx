import { SpaceDashboardOutlined } from '@mui/icons-material';
import { typographyRoles } from '../design-system/tokens/typography';
import { useProductInstallation } from './ProductInstallation';
import { productAvailability, type Product } from './product-admin-model';
import { useLayoutEffect, useRef, useState } from 'react';
import { Box, Collapse, Divider, List, ListItemButton, ListItemIcon, ListItemText, Typography } from '@mui/material';
import type { OnPremSection } from '../app/routes';
import { accountActionIcon, navigationChevron, onPremNavigation, type NavigationItem } from './navigation';

type Props = {
  lab?: boolean;
  organizationName: string;
  activeSection: OnPremSection;
  onNavigate: (section: OnPremSection) => void;
};

function NavigationIcon({ src, size = 16, expanded }: { src: string; size?: number; expanded?: boolean }) {
  // Use the supplied artwork as a mask, retaining its alpha and intrinsic viewBox.
  return <Box component="span" aria-hidden="true" sx={{
    display: 'inline-block', width: size, height: size, flexShrink: 0,
    bgcolor: theme => theme.palette.mode === 'dark' ? 'common.white' : 'common.black',
    maskImage: `url("${src}")`, maskSize: 'contain', maskPosition: 'center', maskRepeat: 'no-repeat',
    transform: expanded ? 'rotate(90deg)' : undefined,
  }} />;
}

const rowSx = {
  minHeight: 40, py: .5, pl: 3, pr: 1, borderRadius: 0, color: 'text.primary',
  '@media(pointer:coarse)': { minHeight: 44 },
  '&.Mui-disabled': { opacity: 1 },
  '&.Mui-selected': { bgcolor: 'action.selected', '&:hover': { bgcolor: 'action.selected' } },
  '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 },
} as const;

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
      sx={{ ...rowSx, width: '100%', textAlign: 'left', ...(nested ? { pl: 7 } : {}) }}>
      {item.id === 'overview' && <ListItemIcon sx={{ minWidth: 32 }}><SpaceDashboardOutlined sx={{ fontSize: 16 }} /></ListItemIcon>}
      {!nested && item.icon && <ListItemIcon sx={{ minWidth: 32 }}><NavigationIcon src={item.icon} /></ListItemIcon>}
      <ListItemText primary={item.label} sx={{ my: 0 }} primaryTypographyProps={typographyRoles.navigationItem} />
      {item.id === 'accounts' && <NavigationIcon src={accountActionIcon} size={24} />}
    </ListItemButton>;
  }

  return <Box component="nav" ref={scrollRef} onScroll={event => { try { sessionStorage.setItem(prefix + 'scroll-v1', String(event.currentTarget.scrollTop)); } catch { /* Storage is optional. */ } }} aria-label="Разделы админ-панели" data-on-prem-sidebar sx={{
    py: 3, height: '100%', overflowY: 'auto', overflowAnchor: 'none', flexShrink: 1,
  }}>
    {onPremNavigation.map((section, index) => <Box key={section.id}>
      {index > 0 && <Divider sx={{ ml: 3, mr: 0, my: 1 }} />}
      <Typography component="div" sx={{ px: 3, pt: index === 0 ? 2 : 1, pb: 1, color: 'text.secondary', ...typographyRoles.navigationHeading, overflowWrap: 'anywhere' }}>
        {section.label ?? organizationName}
      </Typography>
      <List disablePadding>
        {(lab && section.id === 'operations' ? [{ id: 'overview', label: 'Обзор системы', section: 'overview' as const }, ...section.items] : section.items).filter(item => !['boards', 'mail', 'calendar', 'drive', 'documents'].includes(item.id) || productAvailability(scenario, item.id as Product).installed).map(item => item.children ? <Box key={item.id}>
          <ListItemButton component="button" type="button" id={`on-prem-${item.id}-toggle`}
            aria-expanded={!!expanded[item.id]} aria-controls={`on-prem-${item.id}-children`}
            onClick={() => toggle(item.id)}
            sx={{ ...rowSx, width: '100%', textAlign: 'left' }}>
            <ListItemIcon sx={{ minWidth: 32 }}>{item.icon && <NavigationIcon src={item.icon} />}</ListItemIcon>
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
