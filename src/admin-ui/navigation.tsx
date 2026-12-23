import { useId, type ReactNode } from 'react';
import { Box, Collapse, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Tooltip, Typography } from '@mui/material';
import { ExpandMoreOutlined } from '@mui/icons-material';
import { alpha } from '@mui/material/styles';
import { typographyRoles } from '../design-system/tokens/typography';
import { sidebarIconSx, sidebarRowSx, SidebarSectionHeading, standardSidebarWidth, wideCloudSidebarWidth, wideSidebarQuery, wideSidebarWidth } from '../app/sidebar-ui';

export * from './app-header';

export type SidebarWidth = 'standard' | 'cloud' | 'lab';

export type SidebarAction = {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  disabled?: boolean;
};

type SidebarRowContent = {
  id: string;
  label: string;
  icon?: ReactNode;
  onNavigate?: () => void;
  description?: string;
  trailingIndicator?: ReactNode;
  action?: SidebarAction;
};

export type SidebarLink = SidebarRowContent & { href: string; external?: boolean };
export type SidebarButton = SidebarRowContent & { href?: never; external?: never };
export type SidebarDestination = SidebarLink | SidebarButton;

export type SidebarBranch<Item extends SidebarDestination = SidebarLink> = {
  id: string;
  label: string;
  icon?: ReactNode;
  items: readonly Item[];
};

export type AdminSidebarProps = {
  label: string;
  heading?: string;
  width?: SidebarWidth;
  showIcons?: boolean;
  renderBranchIndicator?: (expanded: boolean) => ReactNode;
  groups: readonly { id: string; label?: string; items: readonly (SidebarDestination | SidebarBranch<SidebarDestination>)[] }[];
  activeId?: string;
  expandedIds: readonly string[];
  onToggle: (id: string, expanded: boolean) => void;
};

const navigationRowSx = {
  ...sidebarRowSx, alignItems: 'flex-start', minWidth: 0, textAlign: 'left',
  '@media(pointer:coarse)': { ...sidebarRowSx['@media(pointer:coarse)'], py: .75 },
} as const;
const firstLineIconSx = {
  display: 'inline-flex', alignItems: 'center', height: typographyRoles.navigationItem.lineHeight, flexShrink: 0,
} as const;
const navigationLabelProps = {
  sx: { my: 0, minWidth: 0 },
  slotProps: { primary: { ...typographyRoles.navigationItem, sx: { overflowWrap: 'anywhere' } } },
} as const;

export function AdminSidebar({ label, heading, width = 'standard', showIcons = true, renderBranchIndicator,
  groups, activeId, expandedIds, onToggle }: AdminSidebarProps) {
  const id = useId();
  const wideWidth = { standard: standardSidebarWidth, cloud: wideCloudSidebarWidth, lab: wideSidebarWidth }[width];
  const icon = (node: ReactNode) => showIcons && node && <ListItemIcon aria-hidden sx={{ ...sidebarIconSx, ...firstLineIconSx }}>{node}</ListItemIcon>;

  function destination(item: SidebarDestination, nested = false) {
    const selected = activeId === item.id;
    const { action } = item;
    const unavailable = item.href === undefined && !item.onNavigate;
    const unavailableReason = unavailable ? item.description : undefined;
    const rowProps = {
      selected, 'aria-current': selected ? 'page' as const : undefined, 'aria-description': item.description,
      sx: { ...navigationRowSx, flex: 1, pr: action || item.trailingIndicator ? 1 : 3, ...(nested && { pl: 7 }),
        ...(action && { '&:hover, &.Mui-selected, &.Mui-selected:hover': { bgcolor: 'transparent' } }) },
    } as const;
    const content = <>
      {icon(item.icon)}<ListItemText primary={item.label} {...navigationLabelProps} />
      {item.trailingIndicator && <Box component="span" aria-hidden sx={{ ...firstLineIconSx, ml: 2 }}>{item.trailingIndicator}</Box>}
    </>;

    const row = item.href !== undefined ? <ListItemButton {...rowProps} component="a" href={item.href} target={item.external ? '_blank' : undefined}
        rel={item.external ? 'noopener noreferrer' : undefined} onClick={event => {
          if (!item.onNavigate || item.external || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
          event.preventDefault();
          item.onNavigate();
        }}>{content}</ListItemButton> : <ListItemButton {...rowProps} component="button" type="button"
          disabled={unavailable && !unavailableReason} aria-disabled={unavailable || undefined} disableRipple={unavailable}
          onClick={item.onNavigate}>{content}</ListItemButton>;

    return <Box key={item.id} sx={{ display: 'flex', alignItems: 'stretch', ...(action && {
      bgcolor: selected ? 'action.selected' : undefined,
      '@media (hover: hover)': { '&:hover': selected ? {
        backgroundImage: theme => {
          const overlay = alpha(theme.palette.text.primary, theme.palette.action.hoverOpacity);
          return `linear-gradient(${overlay}, ${overlay})`;
        },
      } : { bgcolor: 'action.hover' } },
    }) }}>
      {unavailableReason ? <Tooltip title={unavailableReason} describeChild disableInteractive>{row}</Tooltip> : row}
      {action && <Tooltip title={action.label}>
        <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
          <IconButton type="button" color="inherit" aria-label={action.label} disabled={action.disabled} onClick={action.onClick}
            sx={{ width: 40, height: 40, '@media(pointer:coarse)': { width: 44, height: 44 },
              '@media (hover: hover)': { '&:hover': { bgcolor: theme => alpha(theme.palette.text.primary, theme.palette.action.focusOpacity) } },
              '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 } }}>
            <Box component="span" aria-hidden sx={{ display: 'inline-flex', fontSize: 24 }}>{action.icon}</Box>
          </IconButton>
        </Box>
      </Tooltip>}
    </Box>;
  }

  return <Box component="nav" aria-label={label} sx={{
    width: standardSidebarWidth, [`@media ${wideSidebarQuery}`]: { width: wideWidth },
    maxWidth: '100%', maxHeight: '100%', overflowY: 'auto', overflowAnchor: 'none', bgcolor: 'background.paper',
  }}>
    {heading && <Typography variant="subtitle2" sx={{ px: 3, pt: 2, overflowWrap: 'anywhere' }}>{heading}</Typography>}
    {groups.map((group, index) => <Box key={group.id}>
      {group.label && <SidebarSectionHeading label={group.label} first={index === 0} />}
      <List component="div" disablePadding>
        {group.items.map(item => {
          if (!('items' in item)) return destination(item);
          const expanded = expandedIds.includes(item.id);
          const controls = `${id}-branch-${item.id}`;
          return <Box key={item.id}>
            <ListItemButton component="button" type="button" aria-expanded={expanded} aria-controls={controls}
              selected={!expanded && item.items.some(child => child.id === activeId)} sx={{ ...navigationRowSx, width: '100%' }}
              onClick={() => onToggle(item.id, !expanded)}>
              {icon(item.icon)}<ListItemText primary={item.label} {...navigationLabelProps} />
              <Box component="span" aria-hidden sx={{ ...firstLineIconSx, ml: 2 }}>
                {renderBranchIndicator ? renderBranchIndicator(expanded) : <ExpandMoreOutlined sx={{ fontSize: 18, transform: expanded ? 'scaleY(-1)' : undefined }} />}
              </Box>
            </ListItemButton>
            <Collapse id={controls} in={expanded}>{item.items.map(child => destination(child, true))}</Collapse>
          </Box>;
        })}
      </List>
    </Box>)}
  </Box>;
}
