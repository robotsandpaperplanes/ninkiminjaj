import { useId, useRef, useState, type ReactNode } from 'react';
import { AppBar, Avatar, Box, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Stack, Toolbar, Tooltip, useTheme } from '@mui/material';
import { CheckOutlined, DarkModeOutlined, FlagOutlined, LightModeOutlined, MenuOutlined, PersonAddOutlined,
  PersonOutlineOutlined, SpaceDashboardOutlined } from '@mui/icons-material';
import ModeSwitch, { type AdminMode } from '../app/ModeSwitch';
import { AdminBrand } from '../shared/AdminBrand';

export type { AdminMode } from '../app/ModeSwitch';
export { HeaderSearchTrigger as AdminHeaderSearchTrigger } from '../shared/HeaderSearchTrigger';
export type { HeaderSearchTriggerProps as AdminHeaderSearchTriggerProps } from '../shared/HeaderSearchTrigger';

export type AdminHeaderAppearance = 'light' | 'dark';
export type AdminHeaderBrand =
  | { type: 'mts-link' }
  | { type: 'corporate'; customLogoSrc?: string; customLogoAlt?: string };

export type AdminHeaderProfile = {
  avatar?: ReactNode;
  label?: string;
  /** Supply open and onOpenChange together to control the profile menu. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  menuContent?: ReactNode | ((close: () => void) => ReactNode);
};

export type AdminHeaderNavigation = {
  onOpen: () => void;
  open?: boolean;
  controls?: string;
};

export type AdminHeaderSystemOverview = {
  onToggle: () => void;
  open: boolean;
  disabled?: boolean;
  controls?: string;
};

export type AdminAppHeaderProps = {
  brand?: AdminHeaderBrand;
  appearance?: AdminHeaderAppearance;
  position?: 'static' | 'sticky' | 'fixed';
  mode?: AdminMode;
  onModeChange?: (mode: AdminMode) => void;
  onComponents?: () => void;
  mobileNavigation?: AdminHeaderNavigation;
  showThemeToggle?: boolean;
  onAppearanceChange?: (appearance: AdminHeaderAppearance) => void;
  showNotifications?: boolean;
  onNotificationsClick?: () => void;
  showPrototypeScenarios?: boolean;
  prototypeScenarios?: ReactNode;
  showProfile?: boolean;
  profile?: AdminHeaderProfile;
  showAddEmployee?: boolean;
  onAddEmployeeClick?: () => void;
  showGlobalSearch?: boolean;
  search?: ReactNode;
  showSystemOverview?: boolean;
  systemOverview?: AdminHeaderSystemOverview;
  /** Override the built-in mode selector or mobile navigation trigger. */
  modeControl?: ReactNode;
  menuControl?: ReactNode;
  /** Contextual actions placed next to the appearance toggle. */
  actions?: ReactNode;
};

function HeaderBrand({ brand, appearance }: { brand?: AdminHeaderBrand; appearance: AdminHeaderAppearance }) {
  const [failedSource, setFailedSource] = useState<string>();
  const source = brand?.type === 'corporate' ? brand.customLogoSrc?.trim() : undefined;
  if (!source || source === failedSource) return <AdminBrand dark={appearance === 'dark'} />;
  return <Box component="img" src={source} alt={brand?.type === 'corporate' ? brand.customLogoAlt ?? 'Логотип организации' : ''}
    onError={() => setFailedSource(source)}
    sx={{ display: 'block', flexShrink: 0, width: 'auto', height: 'auto', maxWidth: { xs: 64, sm: 128 },
      maxHeight: 32, objectFit: 'contain', objectPosition: 'left center' }} />;
}

function ProfileAndAppearance({ profile, appearance, onAppearanceChange }: {
  profile?: AdminHeaderProfile;
  appearance: AdminHeaderAppearance;
  onAppearanceChange?: AdminAppHeaderProps['onAppearanceChange'];
}) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const [localOpen, setLocalOpen] = useState(false);
  const open = profile?.open ?? localOpen;
  const label = profile?.label ?? 'Профиль и оформление';

  function changeOpen(next: boolean) {
    if (profile?.open === undefined) setLocalOpen(next);
    profile?.onOpenChange?.(next);
  }

  const close = () => changeOpen(false);
  const content = profile?.menuContent;

  return <>
    <Tooltip title={label}>
      <IconButton ref={button} id={id} aria-label={label} aria-haspopup="menu" aria-expanded={open}
        aria-controls={open ? `${id}-menu` : undefined} onClick={() => changeOpen(true)} sx={{ p: .5, ml: { xs: 0, sm: .5 } }}>
        <Avatar sx={{ width: 34, height: 34, bgcolor: 'action.selected', color: 'primary.main', border: 1, borderColor: 'divider' }}>
          {profile?.avatar ?? <PersonOutlineOutlined sx={{ fontSize: 21 }} />}
        </Avatar>
      </IconButton>
    </Tooltip>
    <Menu anchorEl={() => button.current} open={open} onClose={close}
      anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }} transformOrigin={{ horizontal: 'right', vertical: 'top' }}
      slotProps={{ list: { id: `${id}-menu`, 'aria-labelledby': id }, paper: { sx: { width: 255, mt: 1 } } }}>
      {typeof content === 'function' ? content(close) : content}
      <MenuItem disabled={!onAppearanceChange} onClick={() => { onAppearanceChange?.('light'); close(); }}>
        <ListItemIcon><LightModeOutlined fontSize="small" /></ListItemIcon>
        <ListItemText>Светлая тема</ListItemText>{appearance === 'light' && <CheckOutlined fontSize="small" color="primary" />}
      </MenuItem>
      <MenuItem disabled={!onAppearanceChange} onClick={() => { onAppearanceChange?.('dark'); close(); }}>
        <ListItemIcon><DarkModeOutlined fontSize="small" /></ListItemIcon>
        <ListItemText>Тёмная тема</ListItemText>{appearance === 'dark' && <CheckOutlined fontSize="small" color="primary" />}
      </MenuItem>
    </Menu>
  </>;
}

export function AdminAppHeader({
  brand, appearance, position = 'static', mode, modeControl, onModeChange, onComponents, mobileNavigation, menuControl,
  showThemeToggle = true, onAppearanceChange, showNotifications = true, onNotificationsClick,
  prototypeScenarios, showPrototypeScenarios = !!prototypeScenarios, showProfile = true, profile, showAddEmployee = false,
  onAddEmployeeClick, search, showGlobalSearch = !!search, showSystemOverview = false, systemOverview, actions,
}: AdminAppHeaderProps) {
  const theme = useTheme();
  const colorMode = appearance ?? theme.palette.mode;
  const dark = colorMode === 'dark';
  const themeLabel = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
  const hasSearch = showGlobalSearch && !!search;
  const hasActions = hasSearch || showThemeToggle || showNotifications || showProfile || showAddEmployee ||
    (showPrototypeScenarios && !!prototypeScenarios) || (showSystemOverview && !!systemOverview) || !!actions;
  const toolbarGap = {
    columnGap: { xs: 0, sm: 2 },
    ...(hasSearch && { '@media (min-width: 600px) and (max-width: 767.98px)': { columnGap: 1 } }),
  };

  return <AppBar position={position} color="inherit" elevation={0} sx={{
    bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider',
    ...(position === 'fixed' && { zIndex: theme.zIndex.drawer + 1 }),
  }}>
    <Toolbar sx={{ minHeight: '64px !important', px: { xs: 1, sm: 2, md: 3 }, ...toolbarGap,
      alignContent: 'center', flexWrap: 'wrap', py: { xs: .5, sm: 0 } }}>
      <Stack direction="row" alignItems="center" sx={{ ...toolbarGap, flex: '1 0 auto', maxWidth: '100%' }}>
        {menuControl ?? (mobileNavigation && <IconButton edge="start" aria-label="Открыть меню" aria-expanded={mobileNavigation.open}
          aria-controls={mobileNavigation.controls} onClick={mobileNavigation.onOpen} sx={{ display: { md: 'none' }, ml: { xs: -1, sm: -1.5 } }}>
          <MenuOutlined />
        </IconButton>)}
        <Stack direction="row" alignItems="center" gap={{ xs: mobileNavigation && !menuControl ? 1 : 1.5, sm: 1.5 }} sx={{ minWidth: 0 }}>
          <HeaderBrand brand={brand} appearance={colorMode} />
          {modeControl ?? <ModeSwitch mode={mode ?? 'cloud'} onChange={onModeChange} onComponents={onComponents} />}
        </Stack>
      </Stack>
      {hasActions && <Stack direction="row" alignItems="center" justifyContent="flex-end" useFlexGap flexWrap="wrap"
        sx={{ ...toolbarGap, maxWidth: '100%', ml: 'auto' }}>
        {hasSearch && search}
        {showThemeToggle && <Tooltip title={themeLabel}>
          <IconButton aria-label={themeLabel} disabled={!onAppearanceChange} onClick={() => onAppearanceChange?.(dark ? 'light' : 'dark')}>
            {dark ? <LightModeOutlined sx={{ fontSize: 22 }} /> : <DarkModeOutlined sx={{ fontSize: 22 }} />}
          </IconButton>
        </Tooltip>}
        {actions}
        {showNotifications && <Tooltip title="Уведомления">
          <IconButton aria-label="Уведомления" disabled={!onNotificationsClick} onClick={onNotificationsClick} sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
            <FlagOutlined sx={{ fontSize: 21 }} />
          </IconButton>
        </Tooltip>}
        {showAddEmployee && <Tooltip title="Добавить сотрудника">
          <IconButton aria-label="Добавить сотрудника" disabled={!onAddEmployeeClick} onClick={onAddEmployeeClick}><PersonAddOutlined sx={{ fontSize: 22 }} /></IconButton>
        </Tooltip>}
        {showSystemOverview && systemOverview && <Tooltip title="Обзор системы"><span>
          <IconButton aria-label="Обзор системы" aria-expanded={systemOverview.open} aria-controls={systemOverview.controls}
            disabled={systemOverview.disabled} color={systemOverview.open ? 'primary' : 'default'} onClick={systemOverview.onToggle}>
            <SpaceDashboardOutlined sx={{ fontSize: 22 }} />
          </IconButton>
        </span></Tooltip>}
        {showPrototypeScenarios && prototypeScenarios}
        {showProfile && <ProfileAndAppearance profile={profile} appearance={colorMode} onAppearanceChange={onAppearanceChange} />}
      </Stack>}
    </Toolbar>
  </AppBar>;
}
