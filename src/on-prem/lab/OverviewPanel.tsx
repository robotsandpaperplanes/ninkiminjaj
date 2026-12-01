import { useCallback, useEffect, useRef } from 'react';
import { Box, Drawer, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { CloseOutlined, OpenInFullOutlined } from '@mui/icons-material';
import Overview, { type OverviewActions } from './Overview';
export const overviewPanelWidth = 380;
export default function OverviewPanel({ open, persistent, onClose, ...actions }: OverviewActions & { open: boolean; persistent: boolean; onClose: () => void }) {
  const scroll = useRef<HTMLDivElement>(null);
  const scrollTop = useRef(0);
  const attachScroll = useCallback((node: HTMLDivElement | null) => {
    scroll.current = node;
    if (node) node.scrollTop = scrollTop.current;
  }, []);
  // Retain the preview position when the Drawer changes between docked and overlay presentation.
  useEffect(() => { if (open && scroll.current) scroll.current.scrollTop = scrollTop.current; }, [open, persistent]);
  return <Drawer anchor="right" variant={persistent ? 'persistent' : 'temporary'} open={open} onClose={onClose}
    ModalProps={{ keepMounted: true, disableScrollLock: false }}
    slotProps={{ paper: { role: 'complementary', 'aria-label': 'Обзор системы', id: 'lab-overview-panel' } }}
    sx={{ '& .MuiDrawer-paper': { width: overviewPanelWidth, maxWidth: '100vw', top: '64px', height: 'calc(100dvh - 64px)', boxSizing: 'border-box', bgcolor: 'background.paper', borderLeft: 1, borderColor: 'divider' } }}>
    <Stack direction="row" alignItems="center" gap={.5} sx={{ p: 2, borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}><Typography component="h2" variant="subtitle1" sx={{ flex: 1 }}>Обзор системы</Typography>
      <Tooltip title="Открыть полный обзор"><IconButton aria-label="Открыть полный обзор" onClick={() => actions.navigate('overview')}><OpenInFullOutlined sx={{ fontSize: 22 }} /></IconButton></Tooltip>
      <Tooltip title="Закрыть обзор"><IconButton aria-label="Закрыть обзор" onClick={onClose}><CloseOutlined sx={{ fontSize: 22 }} /></IconButton></Tooltip>
    </Stack>
    <Box ref={attachScroll} onScroll={event => { scrollTop.current = event.currentTarget.scrollTop; }} sx={{ p: 2, overflowY: 'auto', minHeight: 0, flex: 1 }}><Overview {...actions} /></Box>
  </Drawer>;
}
