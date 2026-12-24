import { useId, type ReactNode, type Ref, type UIEventHandler } from 'react';
import { Box, Collapse, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Tooltip, Typography } from '@mui/material';
import { ExpandMoreOutlined, WarningAmberOutlined } from '@mui/icons-material';
import { alpha, type SxProps, type Theme } from '@mui/material/styles';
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

export type SidebarTrailingElement =
  | { type: 'hidden' }
  | { type: 'warning'; label: string }
  | ({ type: 'action' } & SidebarAction);

type SidebarRowContent = {
  id: string;
  label: string;
  icon?: ReactNode;
  onNavigate?: () => void;
  description?: string;
  trailingElement?: SidebarTrailingElement;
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

export type SidebarGroup = {
  id: string;
  label?: string;
  items: readonly (SidebarDestination | SidebarBranch<SidebarDestination>)[];
};

export type AdminSidebarProps = {
  label: string;
  heading?: string;
  width?: SidebarWidth;
  showIcons?: boolean;
  idPrefix?: string;
  highlightCollapsedBranch?: boolean;
  renderBranchIndicator?: (expanded: boolean) => ReactNode;
  groups: readonly SidebarGroup[];
  activeId?: string;
  expandedIds: readonly string[];
  onToggle: (id: string, expanded: boolean) => void;
  ref?: Ref<HTMLElement>;
  onScroll?: UIEventHandler<HTMLElement>;
  sx?: SxProps<Theme>;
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

export function AdminSidebar({ label, heading, width = 'standard', showIcons = true, idPrefix, highlightCollapsedBranch = true,
  renderBranchIndicator, groups, activeId, expandedIds, onToggle, ref, onScroll, sx = [] }: AdminSidebarProps) {
  const id = useId();
  const prefix = idPrefix ?? id;
  const wideWidth = { standard: standardSidebarWidth, cloud: wideCloudSidebarWidth, lab: wideSidebarWidth }[width];
  const icon = (node: ReactNode) => showIcons && node && <ListItemIcon aria-hidden sx={{ ...sidebarIconSx, ...firstLineIconSx }}>{node}</ListItemIcon>;

  function destination(item: SidebarDestination, nested = false) {
    const selected = activeId === item.id;
    const { trailingElement } = item;
    const action = trailingElement?.type === 'action' ? trailingElement : trailingElement === undefined ? item.action : undefined;
    const warning = trailingElement?.type === 'warning' ? trailingElement : undefined;
    const description = [item.description, warning?.label].filter(Boolean).join('. ') || undefined;
    const unavailable = item.href === undefined && !item.onNavigate;
    const unavailableReason = unavailable ? description : undefined;
    const warningIcon = warning && <WarningAmberOutlined sx={{ fontSize: 24, color: 'error.main' }} />;
    const indicator = warning ? (unavailable ? warningIcon : <Tooltip title={warning.label}>
      <Box component="span" sx={{ display: 'inline-flex' }}>{warningIcon}</Box>
    </Tooltip>) : trailingElement === undefined ? item.trailingIndicator : undefined;
    const rowProps = {
      selected, 'aria-current': selected ? 'page' as const : undefined, 'aria-description': description,
      sx: { ...navigationRowSx, flex: 1, pr: action || indicator ? 1 : 3, ...(nested && { pl: 7 }),
        ...(action && { '&:hover, &.Mui-selected, &.Mui-selected:hover': { bgcolor: 'transparent' } }) },
    } as const;
    const content = <>
      {icon(item.icon)}<ListItemText primary={item.label} {...navigationLabelProps} />
      {indicator && <Box component="span" aria-hidden sx={{ ...firstLineIconSx, ml: 2 }}>{indicator}</Box>}
    </>;

    const row = item.href !== undefined ? <ListItemButton {...rowProps} component="a" href={item.href} target={item.external ? '_blank' : undefined}
        rel={item.external ? 'noopener noreferrer' : undefined} onClick={event => {
          if (!item.onNavigate || item.external || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
          event.preventDefault();
          item.onNavigate();
        }}>{content}</ListItemButton> : <ListItemButton {...rowProps} component="button" type="button"
          disabled={unavailable && !unavailableReason} aria-disabled={unavailable || undefined} disableRipple={unavailable}
          onClick={item.onNavigate}>{content}</ListItemButton>;

    return <Box component="li" key={item.id} sx={{ display: 'flex', alignItems: 'stretch', ...(action && {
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

  return <Box component="nav" aria-label={label} ref={ref} onScroll={onScroll} sx={[{
    width: standardSidebarWidth, [`@media ${wideSidebarQuery}`]: { width: wideWidth },
    maxWidth: '100%', maxHeight: '100%', overflowY: 'auto', overflowAnchor: 'none', bgcolor: 'background.paper',
  }, ...(Array.isArray(sx) ? sx : [sx])]}>
    {heading && <Typography variant="subtitle2" sx={{ px: 3, pt: 2, overflowWrap: 'anywhere' }}>{heading}</Typography>}
    {groups.map((group, index) => {
      const headingId = `${prefix}-${group.id}`;
      return <Box component="section" key={group.id} aria-labelledby={group.label ? headingId : undefined}>
        {group.label && <SidebarSectionHeading id={headingId} label={group.label} first={index === 0} />}
        <List disablePadding>
          {group.items.map(item => {
            if (!('items' in item)) return destination(item);
            const expanded = expandedIds.includes(item.id);
            const toggleId = `${prefix}-${item.id}-toggle`;
            const childrenId = `${prefix}-${item.id}-children`;
            return <Box component="li" key={item.id}>
              <ListItemButton component="button" type="button" id={toggleId} aria-expanded={expanded} aria-controls={childrenId}
                selected={highlightCollapsedBranch && !expanded && item.items.some(child => child.id === activeId)}
                sx={{ ...navigationRowSx, width: '100%' }} onClick={() => onToggle(item.id, !expanded)}>
                {icon(item.icon)}<ListItemText primary={item.label} {...navigationLabelProps} />
                <Box component="span" aria-hidden sx={{ ...firstLineIconSx, ml: 2 }}>
                  {renderBranchIndicator ? renderBranchIndicator(expanded) : <ExpandMoreOutlined sx={{ fontSize: 18, transform: expanded ? 'scaleY(-1)' : undefined }} />}
                </Box>
              </ListItemButton>
              <Collapse in={expanded} timeout="auto">
                <List disablePadding id={childrenId} aria-labelledby={toggleId}>{item.items.map(child => destination(child, true))}</List>
              </Collapse>
            </Box>;
          })}
        </List>
      </Box>;
    })}
  </Box>;
}
