import { useContext, useEffect, useId, useRef, useState } from 'react';
import { Box, Button, Chip, Divider, Drawer, IconButton, Stack, Typography } from '@mui/material';
import { ArrowBackOutlined, CloseOutlined, OpenInNewOutlined } from '@mui/icons-material';
import { ModeVisibility } from '../app/ModeVisibility';
import { AuditDetailsContent, auditDateFormat, auditSourceLabels } from './RoleAuditPage';
import { activityByActor, auditObject, cloudEventLabels, type CloudAuditEvent } from './role-audit';
import type { Employee } from '../employee-data';

const batchSize = 10;

export default function EmployeeActivity({ employee, events, open, onClose, openJournal }: {
  employee: Employee; events: readonly CloudAuditEvent[]; open: boolean; onClose: () => void; openJournal: () => void;
}) {
  const visible = useContext(ModeVisibility);
  const titleId = useId();
  const subtitleId = useId();
  const [selected, setSelected] = useState<CloudAuditEvent | null>(null);
  const [limit, setLimit] = useState(batchSize);
  const entries = activityByActor(events, employee.id);
  const detailBack = useRef<HTMLButtonElement>(null);
  const detailTrigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (selected) detailBack.current?.focus({ preventScroll: true });
    else detailTrigger.current?.focus({ preventScroll: true });
  }, [selected]);
  return <Drawer anchor="right" open={open && visible} onClose={onClose} variant="temporary"
      slotProps={{ paper: { role: 'dialog', 'aria-modal': true, 'aria-labelledby': titleId, 'aria-describedby': subtitleId,
        sx: { width: { xs: '100%', sm: 560 }, maxWidth: '100vw', overflow: 'hidden' } } }}>
      <Stack sx={{ height: '100%', minHeight: 0 }}>
        <Box sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack direction="row" alignItems="flex-start" justifyContent="space-between" gap={1}>
            <Typography id={titleId} component="h2" variant="h6">Последние действия</Typography>
            <IconButton autoFocus aria-label="Закрыть последние действия" onClick={onClose}><CloseOutlined /></IconButton>
          </Stack>
          <Typography id={subtitleId} color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{employee.name}</Typography>
        </Box>
        <Divider />
        <Box sx={{ overflowY: 'auto', flex: 1, px: { xs: 2, sm: 3 }, py: 2 }}>
          {selected && <Stack gap={2} sx={{ mb: 2 }}>
            <Button ref={detailBack} startIcon={<ArrowBackOutlined />} onClick={() => setSelected(null)}
              sx={{ alignSelf: 'flex-start' }}>К последним действиям</Button>
            <Typography component="h3" variant="subtitle1">{cloudEventLabels[selected.type]}</Typography>
            <AuditDetailsContent key={selected.id} event={selected} />
          </Stack>}
          <Box hidden={!!selected}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            В журнал подключены изменения ролей, групп и экспериментальных разрешений. Примеры помечены отдельно.
          </Typography>
          {entries.length === 0 ? <Stack gap={1} sx={{ py: 3 }}>
            <Typography component="h3" variant="subtitle1">Действий пока нет</Typography>
            <Typography variant="body2" color="text.secondary">Здесь появятся значимые действия сотрудника, связанные с управлением ресурсами и настройками.</Typography>
          </Stack> : <Stack component="ul" divider={<Divider component="li" aria-hidden="true" />} sx={{ p: 0, m: 0, listStyle: 'none' }}>
            {entries.slice(0, limit).map(record => <Box component="li" key={record.id} sx={{ py: 1.5 }}>
              <Stack gap={0.5} sx={{ overflowWrap: 'anywhere' }}>
                <Stack direction="row" alignItems="center" flexWrap="wrap" useFlexGap gap={1}>
                  <Typography variant="caption" component="time" dateTime={record.at} color="text.secondary">{auditDateFormat.format(new Date(record.at))} МСК</Typography>
                  {record.source !== 'interaction' && <Chip size="small" label={auditSourceLabels[record.source]} />}
                </Stack>
                <Typography fontWeight={500}>{cloudEventLabels[record.type]} · {auditObject(record).name}</Typography>
                <Typography variant="body2" color="text.secondary">
                  Успешно{record.employee ? ' · Затронутый сотрудник: ' + record.employee.name
                    : record.employees?.length ? ' · Затронутые сотрудники: ' + record.employees.length : ''}
                </Typography>
                <Button size="small" sx={{ alignSelf: 'flex-start' }} onClick={event => { detailTrigger.current = event.currentTarget; setSelected(record); }}
                  aria-label={`Подробнее · ${cloudEventLabels[record.type]} · ${auditObject(record).name}`}>Подробнее</Button>
              </Stack>
            </Box>)}
          </Stack>}
          {limit < entries.length && <Button size="small" onClick={() => setLimit(limit + batchSize)}>Показать ещё</Button>}
          </Box>
        </Box>
        <Divider />
        <Box sx={{ p: { xs: 2, sm: 3 } }}>
          <Button endIcon={<OpenInNewOutlined fontSize="small" />} onClick={openJournal}>Открыть в журнале событий</Button>
        </Box>
      </Stack>
    </Drawer>;
}
