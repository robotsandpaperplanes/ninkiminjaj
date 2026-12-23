import type { ReactNode } from 'react';
import { Alert, Box, Chip, Paper, Stack, Typography, type ChipProps } from '@mui/material';
import { ChangesTable, type ChangesRow } from '../shared/ChangesTable';

export type DetailField = { id: string; label: string; value: ReactNode };
export type DetailStatus = { label: string; color?: ChipProps['color'] };

function DetailFields({ fields }: { fields: readonly DetailField[] }) {
  return <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'minmax(96px, 1fr) minmax(0, 2fr)', gap: '8px 16px' }}>
    {fields.map(({ id, label, value }) => <Box key={id} sx={{ display: 'contents' }}>
      <Typography component="dt" variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{label}</Typography>
      <Box component="dd" sx={{ m: 0, typography: 'body2', overflowWrap: 'anywhere' }}>{value}</Box>
    </Box>)}
  </Box>;
}

export type EntitySummaryProps = {
  title: string;
  subtitle?: string;
  avatar?: ReactNode;
  status?: DetailStatus;
  metadata?: readonly DetailField[];
  related?: readonly DetailField[];
  actions?: ReactNode;
};

export function EntitySummary({ title, subtitle, avatar, status, metadata, related, actions }: EntitySummaryProps) {
  return <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
    <Stack gap={2}>
      <Stack direction="row" useFlexGap flexWrap="wrap" alignItems="center" gap={1.5}>
        {avatar}
        <Box sx={{ flex: '1 1 11rem', minWidth: 0, overflowWrap: 'anywhere' }}>
          <Typography component="h2" variant="h6">{title}</Typography>
          {subtitle && <Typography variant="body2" color="text.secondary">{subtitle}</Typography>}
        </Box>
        {status && <Chip size="small" label={status.label} color={status.color} />}
        {actions && <Stack direction="row" useFlexGap flexWrap="wrap" gap={1}>{actions}</Stack>}
      </Stack>
      {!!metadata?.length && <DetailFields fields={metadata} />}
      {!!related?.length && <Box>
        <Typography component="h3" variant="subtitle1" sx={{ mb: 1 }}>Связанные записи</Typography>
        <DetailFields fields={related} />
      </Box>}
    </Stack>
  </Paper>;
}

export type AuditChange = ChangesRow;
export type AuditEventDetailsProps = {
  eventId?: string;
  actor: ReactNode;
  target: ReactNode;
  timestamp: { label: string; dateTime?: string };
  eventType: string;
  result: DetailStatus;
  changes?: readonly AuditChange[];
  metadata?: readonly DetailField[];
  actions?: ReactNode;
  notice?: string;
  headingLevel?: 'h2' | 'h3' | 'h4';
};

export function AuditEventDetails({ eventId, actor, target, timestamp, eventType, result, changes, metadata, actions, notice,
  headingLevel = 'h3' }: AuditEventDetailsProps) {
  return <Stack gap={2}>
    {notice && <Alert severity="info">{notice}</Alert>}
    <DetailFields fields={[
      { id: 'time', label: 'Дата и время', value: <time dateTime={timestamp.dateTime}>{timestamp.label}</time> },
      { id: 'actor', label: 'Инициатор', value: actor },
      { id: 'type', label: 'Тип события', value: eventType },
      { id: 'target', label: 'Объект', value: target },
      { id: 'result', label: 'Результат', value: <Chip size="small" label={result.label} color={result.color} /> },
      ...(eventId ? [{ id: 'event-id', label: 'ID события', value: eventId }] : []),
    ]} />
    {actions && <Stack direction="row" useFlexGap flexWrap="wrap" gap={1}>{actions}</Stack>}
    {!!changes?.length && <Box sx={{ minWidth: 0 }}>
      <Typography component={headingLevel} variant="subtitle1" sx={{ mb: 1 }}>Изменения</Typography>
      <ChangesTable rows={changes} showArrow />
    </Box>}
    {!!metadata?.length && <Box>
      <Typography component={headingLevel} variant="subtitle1" sx={{ mb: 1 }}>Дополнительные сведения</Typography>
      <DetailFields fields={metadata} />
    </Box>}
  </Stack>;
}
