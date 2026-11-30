import { useContext, useEffect, useState, type ReactNode } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Stack, Typography } from '@mui/material';
import { DemoControls, FeatureVisible } from './shared';

export type DemoScenario = 'success' | 'error' | 'unavailable' | 'loading';
export function AdministrationDemo({ scenario, onChange, onReset }: { scenario: DemoScenario; onChange: (value: DemoScenario) => void; onReset: () => void }) {
  return <DemoControls scenario={scenario} scenarios={ [['success', 'Обычный режим'], ['error', 'Ошибка сохранения'], ['unavailable', 'Данные недоступны'], ['loading', 'Загрузка данных']] } onChange={value => onChange(value as DemoScenario)} onReset={onReset} />;
}
export function DataNotice({ scenario }: { scenario: DemoScenario }) {
  return scenario === 'unavailable' || scenario === 'loading' ? <Alert severity="info" role="status">{scenario === 'loading' ? 'Демонстрация состояния загрузки данных. Выберите обычный режим для продолжения.' : 'Данные временно недоступны. Выберите обычный режим для повторного открытия.'}</Alert> : null;
}
export function SettingsCard({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}><Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} gap={2} sx={{ mb: 2 }}><Typography component="h2" variant="h6">{title}</Typography>{action}</Stack><Stack gap={2}>{children}</Stack></Paper>;
}
export function SettingValue({ label, value }: { label: string; value: ReactNode }) {
  return <Stack direction={{ xs: 'column', sm: 'row' }} gap={1}><Typography color="text.secondary" variant="body2" sx={{ width: { sm: 280 }, flexShrink: 0 }}>{label}</Typography><Typography component="div" variant="body2" sx={{ overflowWrap: 'anywhere', minWidth: 0 }}>{value}</Typography></Stack>;
}
export function AdministrationDialog({ title, open, dirty = false, onClose, actions, children }: { title: string; open: boolean; dirty?: boolean; onClose: () => void; actions?: ReactNode; children: ReactNode }) {
  const visible = useContext(FeatureVisible);
  const [discard, setDiscard] = useState(false);
  useEffect(() => { if (!open) setDiscard(false); }, [open]);
  const close = () => { if (dirty) setDiscard(true); else onClose(); };
  return <Dialog open={open && visible} onClose={close} fullWidth maxWidth={false} aria-labelledby="administration-dialog-title" slotProps={{ paper: { sx: { width: 720, maxWidth: 'calc(100vw - 32px)', maxHeight: 'calc(100dvh - 80px)', m: '40px 16px' } } }}>
    <DialogTitle id="administration-dialog-title" sx={{ flexShrink: 0 }}>{title}</DialogTitle><DialogContent dividers sx={{ overflowY: 'auto' }}>{discard && <Alert severity="warning" sx={{ mb: 2 }}>Отменить несохранённые изменения?</Alert>}{children}</DialogContent><DialogActions sx={{ flexShrink: 0, p: 2, flexWrap: 'wrap', gap: 1 }}>{discard ? <><Button onClick={() => setDiscard(false)}>Продолжить редактирование</Button><Button color="error" onClick={() => { setDiscard(false); onClose(); }}>Отменить изменения</Button></> : <><Button color="inherit" onClick={close}>{actions ? 'Отмена' : 'Закрыть'}</Button>{actions}</>}</DialogActions>
  </Dialog>;
}

// Matches Accounts: 36px action control plus 6px vertical padding on each side.
export const productTableDensity = { '& .MuiTableCell-root': { height: 48, py: '6px', verticalAlign: 'middle', boxSizing: 'border-box' } } as const;
