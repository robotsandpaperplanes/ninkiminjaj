import type { ReactNode, Ref } from 'react';
import { Box, ButtonBase, Stack, Tabs, Typography, type TabsProps } from '@mui/material';
import ArrowBackOutlined from '@mui/icons-material/ArrowBackOutlined';

export const adminPageFrame = {
  px: { xs: 2, sm: 3, md: 5 },
  pb: { xs: 2, sm: 3, md: 5 },
  maxWidth: 1500,
} as const;

const pageSpacing = {
  breadcrumbTop: 2,
  breadcrumbHeight: 3,
  titleHeight: 5,
  sectionGap: 2,
  tabHeight: 6,
  tabPadding: 2,
} as const;

type Breadcrumb = {
  label: string;
  href: string;
  onNavigate?: () => void;
};

export type AdminPageTabs = Pick<TabsProps, 'value' | 'onChange' | 'aria-label' | 'children'>;

export type AdminPageLayoutProps = {
  title: string;
  caption?: ReactNode;
  actions?: ReactNode;
  breadcrumb?: Breadcrumb | readonly [Breadcrumb, ...Breadcrumb[]];
  tabs?: AdminPageTabs;
  titleRef?: Ref<HTMLHeadingElement>;
  children: ReactNode;
};

export default function AdminPageLayout({ title, caption, actions, breadcrumb, tabs, titleRef, children }: AdminPageLayoutProps) {
  const links = breadcrumb && ('href' in breadcrumb ? [breadcrumb] : breadcrumb);
  // Reserve the same space above the title with or without a breadcrumb.
  const topSpacing = pageSpacing.breadcrumbTop + (links ? 0 : pageSpacing.breadcrumbHeight);
  return <Box sx={{ minWidth: 0, pt: topSpacing }}>
    <Box component="header" sx={{ mb: pageSpacing.sectionGap, containerType: 'inline-size' }}>
      {links && <Stack component="nav" direction="row" gap={0.5} aria-label="Навигация по разделам"
        sx={{ height: theme => theme.spacing(pageSpacing.breadcrumbHeight), minWidth: 0, overflowX: 'auto', scrollbarWidth: 'none' }}>
        {links.map(({ label, href, onNavigate }, index) => <ButtonBase component="a" key={href} href={href}
          onClick={event => {
            if (!onNavigate || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            onNavigate();
          }}
          sx={{
            flexShrink: 0, maxWidth: '100%', gap: 0.75, px: 0.75, borderRadius: 1,
            typography: 'body2', fontWeight: 500, color: 'primary.main',
            '&:hover': { bgcolor: 'action.hover' },
            '&.Mui-focusVisible': { outline: '2px solid currentColor', outlineOffset: '-2px' },
          }}>
          {index === 0 && <ArrowBackOutlined aria-hidden fontSize="small" sx={{ fontSize: 16 }} />}
          <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</Box>
        </ButtonBase>)}
      </Stack>}
      <Box sx={{
        display: 'grid', gridTemplateColumns: actions ? 'minmax(0, 1fr) fit-content(70%)' : 'minmax(0, 1fr)',
        columnGap: 2, rowGap: 1, alignItems: 'start',
        '@container (max-width: 640px)': { gridTemplateColumns: 'minmax(0, 1fr)' },
      }}>
        <Typography component="h1" variant="h4" ref={titleRef} tabIndex={titleRef ? -1 : undefined}
          sx={{ lineHeight: theme => theme.spacing(pageSpacing.titleHeight), overflowWrap: 'anywhere', outline: titleRef ? 0 : undefined }}>
          {title}
        </Typography>
        {actions && <Stack direction="row" useFlexGap flexWrap="wrap" gap={1} sx={{
          gridColumn: 2, gridRow: 1, minWidth: 0, justifyContent: 'flex-end', alignItems: 'center', minHeight: theme => theme.spacing(pageSpacing.titleHeight),
          '& .MuiButton-root': { minHeight: theme => theme.spacing(pageSpacing.titleHeight) },
          '@container (max-width: 640px)': { gridColumn: 1, gridRow: 'auto', justifyContent: 'flex-start' },
        }}>{actions}</Stack>}
        {caption && <Box sx={{ gridColumn: '1 / -1', typography: 'body2', color: 'text.secondary', overflowWrap: 'anywhere' }}>{caption}</Box>}
      </Box>
    </Box>
    {tabs && <Tabs {...tabs} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile sx={{
      minWidth: 0, minHeight: theme => theme.spacing(pageSpacing.tabHeight),
      mb: pageSpacing.sectionGap,
      boxShadow: theme => `inset 0 -1px ${theme.palette.divider}`,
      '& .MuiTab-root': { minWidth: 0, minHeight: theme => theme.spacing(pageSpacing.tabHeight), px: pageSpacing.tabPadding },
      '& .MuiTabs-indicator': { height: 2 },
      '& .MuiTab-root.Mui-focusVisible, & .MuiTabs-scrollButtons.Mui-focusVisible': {
        outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '-2px',
      },
    }} />}
    <Box sx={{ minWidth: 0 }}>{children}</Box>
  </Box>;
}
