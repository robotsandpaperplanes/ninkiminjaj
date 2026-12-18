import { useId, type ReactNode } from 'react';
import { Alert, Box, Button, DialogContent, DialogTitle, Stack } from '@mui/material';
import { CloseOutlined } from '@mui/icons-material';
import { Dialog } from './app/ModeVisibility';
import { PreviewChat } from './PreviewChat';

export default function AccessPreview({ open, onClose, title, subtitle, exitLabel, notice, section, onSection, allowedProducts, explanation }: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle: ReactNode;
  exitLabel: string;
  notice: ReactNode;
  section: string;
  onSection: (section: string) => void;
  allowedProducts?: readonly string[];
  explanation: ReactNode;
}) {
  const titleId = useId();
  return <Dialog open={open} onClose={onClose} fullScreen aria-labelledby={titleId}>
    <DialogTitle id={titleId} sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'action.selected' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" gap={1}>
        <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>{title}{subtitle}</Box>
        <Button onClick={onClose} startIcon={<CloseOutlined />} sx={{ flexShrink: 0 }}>{exitLabel}</Button>
      </Stack>
    </DialogTitle>
    <DialogContent sx={{ p: { xs: 2, sm: 3 }, bgcolor: 'background.default' }}>
      <Alert severity="info" sx={{ mb: 3 }}>{notice}</Alert>
      <Stack direction={{ xs: 'column', md: 'row' }} alignItems="flex-start" gap={3}>
        <Box sx={{ width: { xs: '100%', md: 300 }, flexShrink: 0, position: { md: 'sticky' }, top: 0, maxHeight: { md: 'calc(100dvh - 170px)' }, overflowY: 'auto' }}>
          {explanation}
        </Box>
        <Box sx={{ flex: 1, minWidth: 0, width: '100%' }}>
          <PreviewChat section={section} onSection={onSection} allowedProducts={allowedProducts} />
        </Box>
      </Stack>
    </DialogContent>
  </Dialog>;
}
