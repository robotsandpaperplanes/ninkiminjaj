import { useId, type ReactNode } from 'react';
import { Box, Collapse, List, ListItemButton, ListItemIcon, ListItemText, Typography } from '@mui/material';
import { ExpandMoreOutlined } from '@mui/icons-material';
import { typographyRoles } from '../design-system/tokens/typography';
import { sidebarIconSx, sidebarRowSx, SidebarSectionHeading, standardSidebarWidth, wideCloudSidebarWidth, wideSidebarQuery, wideSidebarWidth } from '../app/sidebar-ui';

export * from './app-header';

export type SidebarWidth = 'standard' | 'cloud' | 'lab';

export type SidebarLink = {
  id: string;
  label: string;
  icon?: ReactNode;
  href: string;
  external?: boolean;
  onNavigate?: () => void;
};

export type SidebarBranch = {
  id: string;
  label: string;
  icon?: ReactNode;
  items: readonly SidebarLink[];
};

export type AdminSidebarProps = {
  label: string;
  heading?: string;
  width?: SidebarWidth;
  groups: readonly { id: string; label?: string; items: readonly (SidebarLink | SidebarBranch)[] }[];
  activeId?: string;
  expandedIds: readonly string[];
  onToggle: (id: string, expanded: boolean) => void;
};

export function AdminSidebar({ label, heading, width = 'standard', groups, activeId, expandedIds, onToggle }: AdminSidebarProps) {
  const id = useId();
  const wideWidth = { standard: standardSidebarWidth, cloud: wideCloudSidebarWidth, lab: wideSidebarWidth }[width];
  const icon = (node: ReactNode) => node && <ListItemIcon aria-hidden sx={sidebarIconSx}>{node}</ListItemIcon>;

  function link(item: SidebarLink, nested = false) {
    return <ListItemButton component="a" key={item.id} href={item.href} target={item.external ? '_blank' : undefined}
      rel={item.external ? 'noopener noreferrer' : undefined} selected={activeId === item.id}
      aria-current={activeId === item.id ? 'page' : undefined} sx={{ ...sidebarRowSx, ...(nested && { pl: 5 }) }}
      onClick={event => {
        if (!item.onNavigate || item.external || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        item.onNavigate();
      }}>
      {icon(item.icon)}<ListItemText primary={item.label} sx={{ my: 0 }} slotProps={{ primary: typographyRoles.navigationItem }} />
    </ListItemButton>;
  }

  return <Box component="nav" aria-label={label} sx={{
    width: standardSidebarWidth, [`@media ${wideSidebarQuery}`]: { width: wideWidth },
    maxWidth: '100%', maxHeight: '100%', overflowY: 'auto', bgcolor: 'background.paper',
  }}>
    {heading && <Typography variant="subtitle2" sx={{ px: 3, pt: 2, overflowWrap: 'anywhere' }}>{heading}</Typography>}
    {groups.map((group, index) => <Box key={group.id}>
      {group.label && <SidebarSectionHeading label={group.label} first={index === 0} />}
      <List component="div" disablePadding>
        {group.items.map(item => {
          if ('href' in item) return link(item);
          const expanded = expandedIds.includes(item.id);
          const controls = `${id}-branch-${item.id}`;
          return <Box key={item.id}>
            <ListItemButton component="button" type="button" aria-expanded={expanded} aria-controls={controls} sx={{ ...sidebarRowSx, width: '100%' }}
              onClick={() => onToggle(item.id, !expanded)}>
              {icon(item.icon)}<ListItemText primary={item.label} sx={{ my: 0 }} slotProps={{ primary: typographyRoles.navigationItem }} />
              <ExpandMoreOutlined aria-hidden sx={{ fontSize: 18, transform: expanded ? 'scaleY(-1)' : undefined }} />
            </ListItemButton>
            <Collapse id={controls} in={expanded}>{item.items.map(child => link(child, true))}</Collapse>
          </Box>;
        })}
      </List>
    </Box>)}
  </Box>;
}
