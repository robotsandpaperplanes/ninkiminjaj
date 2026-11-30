import { useState, type ReactNode } from 'react';
import { Alert, Box, Button, DialogActions, DialogContent, DialogTitle, Divider, MenuItem, Stack, Typography } from '@mui/material';
import { PersonOutlineOutlined, PriorityHighOutlined } from '@mui/icons-material';
import { Dialog, TextField } from './app/ModeVisibility';
import { useEmployeeLifecyclePolicy } from './app/EmployeeLifecyclePolicy';
import { employeeDeletionNotice, employeeRetentionDays, employeeRetentionLabel, isEmployeeLifecyclePolicy, unfinishedTransferActions, type EmployeeLifecyclePolicy } from './employee-lifecycle-model';

function PersonAlertIcon() {
  // Compose the available outlined person and exclamation assets; neither is a filled-person glyph.
  return <Box component="span" aria-hidden="true" data-employee-policy-icon="person-alert" sx={{ display: 'inline-flex', position: 'relative', width: 24, height: 24, flexShrink: 0 }}>
    <PersonOutlineOutlined sx={{ fontSize: 24 }} />
    <PriorityHighOutlined sx={{ position: 'absolute', right: -3, top: 2, fontSize: 12 }} />
  </Box>;
}

export function EmployeeDeletionPolicyInformer({ onEdit }: { onEdit: () => void }) {
  const { policy } = useEmployeeLifecyclePolicy();
  const notice = employeeDeletionNotice(policy);
  return <Alert severity={notice.severity} icon={policy.automaticDeletion ? undefined : <PersonAlertIcon />} aria-label="Политика удаления сотрудников"
    action={<Button color="inherit" size="small" onClick={onEdit}>Изменить</Button>}
    sx={{ alignItems: 'center', '& .MuiAlert-message': { minWidth: 0, flex: 1 }, '& .MuiAlert-action': { alignItems: 'center', pt: 0, mr: 0 }, '@media (max-width: 599px)': { flexWrap: 'wrap', '& .MuiAlert-message': { flexBasis: 'calc(100% - 40px)' }, '& .MuiAlert-action': { ml: 'auto', pl: 0 } } }}>
    <Typography variant="body2">{notice.message}</Typography>
    {notice.detail && <Typography variant="body2" sx={{ mt: .25 }}>{notice.detail}</Typography>}
  </Alert>;
}

const selectStyle = {
  maxWidth: '100%', flexShrink: 0, alignSelf: { xs: 'flex-end', sm: 'center' },
  '& .MuiInputBase-root': { bgcolor: 'transparent' },
  '& .MuiSelect-select': { py: .5, pl: 0, pr: 3.5, textAlign: 'right' },
} as const;

function PolicyRow({ label, id, disabled = false, children }: { label: string; id: string; disabled?: boolean; children: ReactNode }) {
  return <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} alignItems={{ sm: 'center' }} justifyContent="space-between" sx={{ px: 3, py: 2 }}>
    <Typography id={id} variant="body2" sx={{ minWidth: 0, color: disabled ? 'text.disabled' : 'text.primary' }}>{label}</Typography>
    {children}
  </Stack>;
}

export function EmployeeDeletionPolicyDialog({ open, onClose, notify }: { open: boolean; onClose: () => void; notify: (message: string) => void }) {
  const { policy, setPolicy } = useEmployeeLifecyclePolicy();
  const [draft, setDraft] = useState(() => ({ ...policy }));
  const [error, setError] = useState('');
  return <Dialog open={open} onClose={onClose} maxWidth={false} aria-labelledby="employee-deletion-policy-title" aria-describedby="employee-deletion-policy-description"
    slotProps={{ paper: { sx: { m: { xs: 2, sm: '40px' }, width: 720, maxWidth: 'calc(100% - 32px)', maxHeight: 'calc(100dvh - 80px)' } } }}>
    <Box component="form" noValidate sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }} onSubmit={event => {
      event.preventDefault();
      if (!isEmployeeLifecyclePolicy(draft)) { setError('Выберите поддерживаемые параметры удаления сотрудников'); return; }
      setPolicy({ ...draft }); onClose(); notify('Политика удаления сотрудников сохранена');
    }}>
      <Box sx={{ p: 3, pb: 2, flexShrink: 0 }}>
        <DialogTitle id="employee-deletion-policy-title" sx={{ p: 0 }}>Блокировка и удаление сотрудников</DialogTitle>
        <Typography id="employee-deletion-policy-description" variant="body2" color="text.secondary" sx={{ mt: 1 }}>Настройте хранение и удаление данных заблокированных сотрудников организации</Typography>
      </Box>
      <DialogContent sx={{ p: 0, minHeight: 0, overscrollBehavior: 'contain' }}>
        {error && <Alert severity="error" sx={{ mx: 3, mb: 1 }}>{error}</Alert>}
        <Stack divider={<Divider sx={{ ml: 3 }} />}>
          <PolicyRow id="employee-auto-deletion-label" label="Автоматическое удаление">
            <TextField select variant="standard" value={draft.automaticDeletion ? 'enabled' : 'disabled'} sx={{ ...selectStyle, width: 160 }}
              slotProps={{ input: { disableUnderline: true }, select: { labelId: 'employee-auto-deletion-label' } }}
              onChange={event => setDraft(previous => ({ ...previous, automaticDeletion: event.target.value === 'enabled' }))}>
              <MenuItem value="enabled">Включено</MenuItem><MenuItem value="disabled">Отключено</MenuItem>
            </TextField>
          </PolicyRow>
          <PolicyRow id="employee-deletion-interval-label" label="Удалять через" disabled={!draft.automaticDeletion}>
            <TextField select variant="standard" value={draft.retentionDays} disabled={!draft.automaticDeletion} sx={{ ...selectStyle, width: 160 }}
              slotProps={{ input: { disableUnderline: true }, select: { labelId: 'employee-deletion-interval-label' } }}
              onChange={event => setDraft(previous => ({ ...previous, retentionDays: Number(event.target.value) as EmployeeLifecyclePolicy['retentionDays'] }))}>
              {employeeRetentionDays.map(days => <MenuItem key={days} value={days}>{employeeRetentionLabel(days)}</MenuItem>)}
            </TextField>
          </PolicyRow>
          <PolicyRow id="employee-incomplete-transfer-label" label="Незавершённая передача данных" disabled={!draft.automaticDeletion}>
            <TextField select variant="standard" value={draft.unfinishedTransfer} disabled={!draft.automaticDeletion} sx={{ ...selectStyle, width: 272 }}
              slotProps={{ input: { disableUnderline: true }, select: { labelId: 'employee-incomplete-transfer-label' } }}
              onChange={event => setDraft(previous => ({ ...previous, unfinishedTransfer: event.target.value as EmployeeLifecyclePolicy['unfinishedTransfer'] }))}>
              {unfinishedTransferActions.map(action => <MenuItem key={action.value} value={action.value}>{action.label}</MenuItem>)}
            </TextField>
          </PolicyRow>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2.5, flexShrink: 0, borderTop: 1, borderColor: 'divider' }}><Button onClick={onClose}>Отмена</Button><Button type="submit" variant="contained">Применить</Button></DialogActions>
    </Box>
  </Dialog>;
}
