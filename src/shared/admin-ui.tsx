import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Alert, Box, Button, DialogActions, DialogContent, DialogTitle, Paper, Stack, Typography } from '@mui/material';
import { AddPhotoAlternateOutlined } from '@mui/icons-material';
import { Dialog } from '../app/ModeVisibility';

export function readWorkingCopy<T>(key: string, seed: () => T, valid: (value: unknown) => value is T): T {
  try { const value: unknown = JSON.parse(localStorage.getItem(key) ?? 'null'); return valid(value) ? value : seed(); }
  catch { return seed(); }
}
export function writeWorkingCopy(key: string, value: unknown): boolean {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
export function PageHeading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <Stack gap={1} sx={{ mb: 3 }}><Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} gap={2}><Typography component="h1" variant="h4">{title}</Typography>{action}</Stack>{description && <Typography color="text.secondary" variant="body2">{description}</Typography>}</Stack>;
}
export function EmptyState({ title, action }: { title: string; action?: ReactNode }) {
  return <Paper variant="outlined" sx={{ px: 2, py: { xs: 6, sm: 8 }, textAlign: 'center' }}>
    <Stack gap={2} alignItems="center">
      <Typography component="h2" variant="h6">{title}</Typography>
      {action}
    </Stack>
  </Paper>;
}
export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return <Paper component="section" variant="outlined" sx={{ p: { xs: 2, sm: 3 }, minWidth: 0 }}><Typography component="h2" variant="h6" sx={{ mb: 2 }}>{title}</Typography><Stack gap={2}>{children}</Stack></Paper>;
}
export function FormDialog({ title, open, onClose, children, actions }: { title: string; open: boolean; onClose: () => void; children: ReactNode; actions?: ReactNode }) {
  const id = useId();
  return <Dialog open={open} onClose={onClose} fullWidth maxWidth={false} aria-labelledby={id} slotProps={{ paper: { sx: { width: 800, maxWidth: 'calc(100vw - 32px)', maxHeight: 'calc(100dvh - 80px)', m: '40px 16px' } } }}><DialogTitle id={id} sx={{ flexShrink: 0 }}>{title}</DialogTitle><DialogContent dividers sx={{ overflowY: 'auto' }}>{children}</DialogContent><DialogActions sx={{ p: 2, flexShrink: 0, gap: 1, flexWrap: 'wrap' }}><Button color="inherit" onClick={onClose}>{actions ? 'Отмена' : 'Закрыть'}</Button>{actions}</DialogActions></Dialog>;
}
export function ConfirmAction({ title, open, onClose, onConfirm, children, label = 'Подтвердить' }: { title: string; open: boolean; onClose: () => void; onConfirm: () => void; children: ReactNode; label?: string }) {
  return <FormDialog title={title} open={open} onClose={onClose} actions={<Button color="error" onClick={onConfirm}>{label}</Button>}><Typography variant="body2">{children}</Typography></FormDialog>;
}
export function ImageUpload({ label, value, onChange, backgrounds = false, light = false }: { label: string; value: string; onChange: (value: string) => void; backgrounds?: boolean; light?: boolean }) {
  const [error, setError] = useState('');
  // FileReader completes asynchronously; always use the latest form callback.
  const changeRef = useRef(onChange);
  changeRef.current = onChange;
  const readVersion = useRef(0);
  useEffect(() => () => { readVersion.current += 1; }, []);
  const id = useId();
  const accept = backgrounds ? '.png,.jpg,.jpeg' : '.svg,.png,.jpg,.jpeg,.tif,.tiff';
  const load = (file?: File) => {
    if (!file) return;
    const allowed = backgrounds ? /\.(png|jpe?g)$/i : /\.(svg|png|jpe?g|tiff?)$/i;
    if (!allowed.test(file.name) || file.size > 1024 * 1024) { setError('Выберите изображение подходящего формата размером до 1 МБ.'); return; }
    const reader = new FileReader();
    const version = ++readVersion.current;
    reader.onerror = () => { if (version === readVersion.current) setError('Не удалось прочитать файл. Выберите его повторно.'); };
    reader.onload = () => { if (version === readVersion.current && typeof reader.result === 'string') { changeRef.current(reader.result); setError(''); } };
    reader.readAsDataURL(file);
  };
  return <Stack gap={1} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); load(e.dataTransfer.files[0]); }}><Typography variant="subtitle2">{label}</Typography><Paper variant="outlined" sx={{ p: 2, minHeight: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: light ? 'grey.900' : 'common.white', overflow: 'hidden' }}>{value ? <Box component="img" src={value} alt={label} onError={() => setError('Браузер не может показать изображение. Используйте PNG, JPG или SVG.')} sx={{ maxWidth: '100%', maxHeight: 140, objectFit: 'contain' }} /> : <AddPhotoAlternateOutlined sx={{ color: 'grey.500' }} fontSize="large" />}</Paper><Typography variant="caption" color="text.secondary">{backgrounds ? 'JPG, PNG. Рекомендуется 1280 × 720 (16:9).' : 'SVG, PNG, TIFF, JPG. Рекомендуется 200 × 50.'} До 1 МБ. Можно перетащить файл.</Typography><Stack direction="row" gap={1}><Button component="label" htmlFor={id}>{value ? 'Изменить' : 'Выбрать файл'}<input id={id} type="file" accept={accept} aria-label={label} hidden onChange={e => { load(e.target.files?.[0]); e.target.value = ''; }} /></Button><Button color="inherit" disabled={!value} onClick={() => { readVersion.current += 1; onChange(''); setError(''); }}>Удалить</Button></Stack>{error && <Alert severity="error">{error}</Alert>}</Stack>;
}
