import { useState } from 'react';
import { Button } from '@mui/material';
import { ConfirmAction, readWorkingCopy, writeWorkingCopy } from '../shared/admin-ui';

export function useFeatureState<T>(section: string, seed: () => T, valid: (value: unknown) => value is T, notify: (message: string) => void) {
  const key = `mts-link-cloud-${section}-v1`;
  const [state, setState] = useState(() => readWorkingCopy(key, seed, valid));
  const save = (next: T, message = 'Изменения сохранены') => { const persisted = writeWorkingCopy(key, next); setState(next); notify(persisted ? message : 'Изменения сохранены в сеансе. Хранилище браузера недоступно или заполнено.'); };
  return { state, save, reset: () => { const next = seed(); save(next, 'Демоданные текущего раздела восстановлены'); return next; } };
}
export function ResetFeature({ onReset }: { onReset: () => void }) {
  const [open, setOpen] = useState(false);
  return <><Button color="inherit" sx={{ mt: 3 }} onClick={() => setOpen(true)}>Сбросить демоданные</Button><ConfirmAction title="Сбросить демоданные раздела?" open={open} label="Сбросить" onClose={() => setOpen(false)} onConfirm={() => { onReset(); setOpen(false); }}>Будут восстановлены исходные данные текущего раздела. Остальные разделы сохранятся.</ConfirmAction></>;
}
