import { useId, type ReactNode } from 'react';
import { Box, Tab, Tabs } from '@mui/material';

export { default as AdminPageLayout, adminPageFrame } from '../shared/AdminPageLayout';
export type { AdminPageLayoutProps, AdminPageTabs } from '../shared/AdminPageLayout';

export type AdminTabsProps = {
  label: string;
  items: readonly { id: string; label: string; content: ReactNode; disabled?: boolean }[];
  value: string;
  onChange: (value: string) => void;
  keepMounted?: boolean;
};

export function AdminTabs({ label, items, value, onChange, keepMounted }: AdminTabsProps) {
  const id = useId();
  return <Box sx={{ minWidth: 0 }}>
    <Tabs aria-label={label} value={items.some(item => item.id === value) ? value : false}
      onChange={(_, next: string) => onChange(next)} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile
      sx={{ boxShadow: theme => `inset 0 -1px ${theme.palette.divider}` }}>
      {items.map(item => <Tab key={item.id} id={`${id}-tab-${item.id}`} aria-controls={`${id}-panel-${item.id}`}
        label={item.label} value={item.id} disabled={item.disabled} />)}
    </Tabs>
    {items.map(item => <Box key={item.id} role="tabpanel" id={`${id}-panel-${item.id}`}
      aria-labelledby={`${id}-tab-${item.id}`} hidden={item.id !== value} tabIndex={item.id === value ? 0 : undefined} sx={{ pt: 2 }}>
      {(item.id === value || keepMounted) && item.content}
    </Box>)}
  </Box>;
}
