import { Box, Divider, Typography } from '@mui/material';
import { typographyRoles } from '../design-system/tokens/typography';

export const standardSidebarWidth = 240;
export const wideSidebarWidth = 280;
export const wideCloudSidebarWidth = 320;
export const wideSidebarQuery = '(min-width:1440px)';

export const sidebarIconSx = { minWidth: 32 } as const;
export const sidebarNavSx = { py: 3, height: '100%', overflowY: 'auto', overflowAnchor: 'none', flexShrink: 1 } as const;
export const sidebarNavWithoutScrollbarSx = {
  ...sidebarNavSx,
  scrollbarWidth: 'none',
  '&::-webkit-scrollbar': { display: 'none' },
} as const;
export const sidebarRowSx = {
  minHeight: 40, py: .5, pl: 3, pr: 1, borderRadius: 0, color: 'text.primary',
  '@media(pointer:coarse)': { minHeight: 44 },
  '&.Mui-disabled': { opacity: 1 },
  '&.Mui-selected': { bgcolor: 'action.selected', '&:hover': { bgcolor: 'action.selected' } },
  '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 },
} as const;

export function SidebarSectionHeading({ id, label, first, divider = !first }: { id?: string; label: string; first: boolean; divider?: boolean }) {
  return <>
    {divider && <Divider sx={{ ml: 3, mr: 0, my: 1 }} />}
    <Typography id={id} component="div" sx={{
      px: 3, pt: first ? 2 : 1, pb: 1, color: 'text.secondary', ...typographyRoles.navigationHeading, overflowWrap: 'anywhere',
    }}>{label}</Typography>
  </>;
}

export function NavigationIcon({ src, size = 16, expanded }: { src: string; size?: number; expanded?: boolean }) {
  // Use the supplied artwork as a mask, retaining its alpha and intrinsic viewBox.
  return <Box component="span" aria-hidden="true" sx={{
    display: 'inline-block', width: size, height: size, flexShrink: 0,
    bgcolor: theme => theme.palette.mode === 'dark' ? 'common.white' : 'common.black',
    maskImage: `url("${src}")`, maskSize: 'contain', maskPosition: 'center', maskRepeat: 'no-repeat',
    transform: expanded ? 'rotate(90deg)' : undefined,
  }} />;
}
