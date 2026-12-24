import { useId, type ReactNode } from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Drawer, IconButton, LinearProgress, Stack, Typography, type DrawerProps } from '@mui/material';
import { CloseOutlined } from '@mui/icons-material';
import { AdminTabs, type AdminTabsProps } from './layout';

export type ConfirmationDialogProps = {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  pending?: boolean;
  error?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmationDialog({ open, title, children, confirmLabel = 'Подтвердить', cancelLabel = 'Отмена',
  destructive, pending, error, onConfirm, onCancel }: ConfirmationDialogProps) {
  const id = useId();
  return <Dialog open={open} onClose={pending ? undefined : onCancel} aria-labelledby={`${id}-title`}
    aria-describedby={`${id}-description`} disableEscapeKeyDown={pending} fullWidth maxWidth="xs">
    <DialogTitle id={`${id}-title`}>{title}</DialogTitle>
    <DialogContent>
      <Box id={`${id}-description`}>{children}</Box>
      {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      {pending && <LinearProgress aria-label="Выполняется операция" sx={{ mt: 2 }} />}
    </DialogContent>
    <DialogActions sx={{ flexWrap: 'wrap' }}>
      <Button autoFocus disabled={pending} onClick={onCancel}>{cancelLabel}</Button>
      <Button variant="contained" color={destructive ? 'error' : 'primary'} disabled={pending} onClick={onConfirm}>{confirmLabel}</Button>
    </DialogActions>
  </Dialog>;
}

export type EntityDetailsDrawerProps = {
  open: boolean;
  title: string;
  sx?: DrawerProps['sx'];
  summary?: ReactNode;
  sections: readonly { id: string; title: string; content: ReactNode }[];
  actions?: ReactNode;
  headerActions?: ReactNode;
  tabs?: AdminTabsProps;
  loading?: boolean;
  pending?: boolean;
  error?: string;
  readOnly?: boolean;
  saveDisabled?: boolean;
  onSave?: () => void;
  onClose: () => void;
};

export function EntityDetailsDrawer({ open, title, sx, summary, sections, actions, headerActions, tabs, loading, pending, error, readOnly,
  saveDisabled, onSave, onClose }: EntityDetailsDrawerProps) {
  const id = useId();
  const canSave = onSave && !readOnly;

  return <Drawer anchor="right" open={open} sx={sx} onClose={pending ? undefined : onClose} ModalProps={{ disableEscapeKeyDown: pending }}
    slotProps={{ paper: { role: 'dialog', 'aria-modal': true, 'aria-labelledby': id, sx: { width: 480, maxWidth: '100%', overflow: 'hidden' } } }}>
    <Stack direction="row" alignItems="start" justifyContent="space-between" gap={2} sx={{ p: 2 }}>
      <Typography id={id} component="h2" variant="h6" sx={{ overflowWrap: 'anywhere' }}>{title}</Typography>
      <Stack direction="row" alignItems="center" gap={1} sx={{ flexShrink: 0 }}>
        {headerActions}
        <IconButton aria-label="Закрыть" disabled={pending} onClick={onClose}><CloseOutlined /></IconButton>
      </Stack>
    </Stack>
    <Divider />
    {pending && <LinearProgress aria-label="Сохранение" />}
    <Stack gap={2} sx={{ p: 2, flex: 1, minHeight: 0, overflowY: 'auto', overflowWrap: 'anywhere' }} aria-busy={loading}>
      {error && <Alert severity="error">{error}</Alert>}
      {loading ? <LinearProgress aria-label="Загрузка сведений" /> : <>
        {summary}
        {tabs && <AdminTabs {...tabs} />}
        {sections.map(section => <Box component="section" key={section.id} aria-labelledby={`${id}-${section.id}`}>
          <Typography id={`${id}-${section.id}`} component="h3" variant="subtitle1" sx={{ mb: 1 }}>{section.title}</Typography>
          {section.content}
        </Box>)}
      </>}
    </Stack>
    <Divider />
    <Stack direction="row" useFlexGap gap={1} flexWrap="wrap" alignItems="center" justifyContent="flex-end" sx={{ p: 2 }}>
      {actions}
      <Button disabled={pending} onClick={onClose}>{canSave ? 'Отмена' : 'Закрыть'}</Button>
      {canSave && <Button variant="contained" disabled={loading || pending || saveDisabled} onClick={onSave}>Сохранить</Button>}
    </Stack>
  </Drawer>;
}
