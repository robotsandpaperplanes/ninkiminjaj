import { useEffect, useId, useState } from 'react';
import { Box, Button, ButtonBase, DialogActions, DialogContent, DialogTitle, Paper, Stack, Typography } from '@mui/material';
import { ChevronRightOutlined } from '@mui/icons-material';
import { Dialog, TextField } from '../../app/ModeVisibility';

export function OrganizationInfoRow({ label, value, onClick, divider = false }: { label: string; value: string; onClick: () => void; divider?: boolean }) {
  return <ButtonBase onClick={onClick} sx={{
    position: 'relative', width: '100%', minHeight: 56, display: 'grid', alignItems: 'center',
    gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.35fr) auto', gap: { xs: 1, sm: 2 },
    pl: { xs: 2, sm: 3 }, pr: { xs: 1.5, sm: 2 }, py: 1, textAlign: 'left',
    '&:hover': { bgcolor: 'action.hover' },
    '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '-2px' },
    ...(divider && { '&::after': { content: '""', position: 'absolute', bottom: 0, left: { xs: 16, sm: 24 }, right: 0, borderBottom: '1px solid', borderColor: 'divider', pointerEvents: 'none' } }),
  }}>
    <Typography component="span" sx={{ overflowWrap: 'anywhere' }}>{label}</Typography>
    <Typography component="span" sx={{ textAlign: 'right', overflowWrap: 'anywhere' }}>{value}</Typography>
    <ChevronRightOutlined color="action" sx={{ flexShrink: 0 }} />
  </ButtonBase>;
}

export function OrganizationInfoCard({ name, slug, onSave, onDirty }: { name: string; slug: string; onSave: (name: string) => boolean; onDirty?: (dirty: boolean) => void }) {
  const id = useId();
  const [editor, setEditor] = useState<'name' | 'slug' | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const dirty = editor === 'name' && draft.trim() !== name;
  useEffect(() => { onDirty?.(dirty); }, [dirty, onDirty]);
  function close() { setEditor(null); setError(''); }
  function dismiss() {
    if (dirty) setError('Сохраните или отмените изменения.');
    else close();
  }
  return <Paper component="section" variant="outlined" sx={{ minWidth: 0, overflow: 'hidden' }}>
    <Box sx={{ px: { xs: 2, sm: 3 }, pt: 2.5 }}>
      <Typography component="h2" variant="h6" sx={{ mb: 1, fontSize: 16, lineHeight: '24px' }}>Основная информация</Typography>
      <Typography variant="body2" color="text.secondary">Эти настройки применяются для новых сотрудников</Typography>
    </Box>
    <OrganizationInfoRow label="Название организации" value={name} divider onClick={() => { setDraft(name); setError(''); setEditor('name'); }} />
    <OrganizationInfoRow label="Домен" value={slug} onClick={() => setEditor('slug')} />
    <Dialog open={editor !== null} onClose={dismiss} fullWidth maxWidth="xs" aria-labelledby={id}>
      <DialogTitle id={id}>{editor === 'name' ? 'Название организации' : 'Домен'}</DialogTitle>
      <DialogContent>
        {editor === 'name' ? <TextField autoFocus fullWidth required label="Название организации" value={draft} error={!!error || !draft.trim()}
          helperText={error || (!draft.trim() ? 'Введите название организации' : undefined)} onChange={event => { setDraft(event.target.value); setError(''); }} sx={{ mt: 1 }} />
          : <Stack gap={1}><Typography sx={{ overflowWrap: 'anywhere' }}>{slug}</Typography><Typography color="text.secondary" variant="body2">Домен организации недоступен для изменения.</Typography></Stack>}
      </DialogContent>
      <DialogActions><Button onClick={close}>{editor === 'name' ? 'Отмена' : 'Закрыть'}</Button>
        {editor === 'name' && <Button variant="contained" disabled={!draft.trim() || draft.trim() === name} onClick={() => {
          if (onSave(draft.trim())) close(); else setError('Не удалось сохранить название.');
        }}>Сохранить</Button>}
      </DialogActions>
    </Dialog>
  </Paper>;
}
