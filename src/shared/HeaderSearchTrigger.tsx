import type { ReactNode } from 'react';
import { Box, ButtonBase, SvgIcon, Tooltip, Typography, useTheme } from '@mui/material';

const expandedTrigger = '@media (min-width: 768px)';

export type HeaderSearchTriggerProps = {
  onClick: () => void;
  shortcut?: 'control' | 'meta';
  enhanceContrast?: boolean;
  accessibleLabel?: string;
};

export function HeaderSearchIcon() {
  return <SvgIcon viewBox="0 -960 960 960" sx={{ fontSize: 22 }} aria-hidden="true">
    <path d="M784-120 532-372q-30 24-69 38t-83 14q-109 0-184.5-75.5T120-580q0-109 75.5-184.5T380-840q109 0 184.5 75.5T640-580q0 44-14 83t-38 69l252 252-56 56ZM380-400q75 0 127.5-52.5T560-580q0-75-52.5-127.5T380-760q-75 0-127.5 52.5T200-580q0 75 52.5 127.5T380-400Z" />
  </SvgIcon>;
}

export function HeaderShortcutKey({ children, color = 'text.secondary' }: {
  children: ReactNode; color?: 'text.primary' | 'text.secondary';
}) {
  return <Box component="kbd" sx={{
    border: 1, borderColor: 'divider', borderRadius: 1, px: .625, py: .125,
    fontFamily: 'inherit', fontSize: '0.75rem', fontVariantNumeric: 'tabular-nums',
    lineHeight: 1.4, whiteSpace: 'nowrap', color,
  }}>{children}</Box>;
}

export function HeaderSearchTrigger({ onClick, shortcut, enhanceContrast = true, accessibleLabel }: HeaderSearchTriggerProps) {
  const theme = useTheme();
  const color = enhanceContrast && theme.palette.mode === 'light' ? 'text.primary' : 'text.secondary';
  const hint = shortcut === 'meta' ? '⌘ K' : shortcut === 'control' ? 'Ctrl K' : undefined;

  return <Tooltip title={hint ? `Поиск (${hint})` : 'Поиск'} describeChild disableInteractive>
    <ButtonBase type="button" aria-label={accessibleLabel ?? (hint ? `Глобальный поиск ${hint}` : 'Глобальный поиск')} aria-haspopup="dialog"
      aria-keyshortcuts={shortcut ? (shortcut === 'meta' ? 'Meta+K' : 'Control+K') : undefined} onClick={onClick} sx={theme => ({
        width: 36, height: 36, px: 0, gap: 1,
        flexShrink: 0, justifyContent: 'center', border: 1, borderColor: 'divider',
        borderRadius: 1.5, color: 'text.secondary', bgcolor: 'action.hover',
        '&:hover': { bgcolor: 'action.selected', color: 'text.primary' },
        '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
        [expandedTrigger]: { width: 148, px: 1, justifyContent: 'flex-start' },
        [theme.breakpoints.up('lg')]: { width: 208 },
        [theme.breakpoints.up('xl')]: { width: 240 },
      })}>
      <HeaderSearchIcon />
      <Box sx={{ flex: 1, display: 'none', [expandedTrigger]: { display: 'flex' }, alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Typography variant="body2" color={color === 'text.primary' ? color : undefined}>Поиск</Typography>
        {hint && <HeaderShortcutKey color={color}>{hint}</HeaderShortcutKey>}
      </Box>
    </ButtonBase>
  </Tooltip>;
}
