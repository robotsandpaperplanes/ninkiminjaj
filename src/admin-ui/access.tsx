import type { ReactNode } from 'react';
import { Box, Button, Chip, Stack, Typography } from '@mui/material';
import { AdminDataTable, type TableColumn } from './data-display';
import type { DetailStatus } from './details';

export type PermissionSource = {
  id: string;
  label: ReactNode;
  contribution?: string;
};

export type EffectivePermissionRow = {
  id: string;
  label: string;
  effective: DetailStatus;
  inherited?: string;
  sources?: readonly PermissionSource[];
  override?: string;
  overrideAction?: { label: string; onClick: () => void; disabled?: boolean };
};

export type EffectivePermissionsViewProps = {
  label?: string;
  permissions: readonly EffectivePermissionRow[];
  readOnly?: boolean;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
};

const columns: readonly TableColumn<EffectivePermissionRow>[] = [
  { id: 'permission', header: 'Право', cell: row => row.label },
  { id: 'effective', header: 'Итог', cell: row => <Chip size="small" label={row.effective.label} color={row.effective.color} /> },
  { id: 'inherited', header: 'Унаследовано', cell: row => row.inherited ?? '—' },
  { id: 'sources', header: 'Источники', cell: row => row.sources?.length ? <Stack component="ul" gap={0.75} sx={{ m: 0, pl: 2 }}>
    {row.sources.map(source => <Box component="li" key={source.id}>
      {source.label}
      {source.contribution && <Typography display="block" variant="caption" color="text.secondary">{source.contribution}</Typography>}
    </Box>)}
  </Stack> : '—' },
  { id: 'override', header: 'Индивидуальное разрешение', cell: row => row.override ?? '—' },
];

export function EffectivePermissionsView({ label = 'Итоговые права', permissions, readOnly, loading, error, onRetry }: EffectivePermissionsViewProps) {
  const rowActions = !readOnly && permissions.some(row => row.overrideAction)
    ? ({ label, overrideAction }: EffectivePermissionRow) => overrideAction && <Button
      aria-label={overrideAction.label + ' — ' + label} onClick={overrideAction.onClick} disabled={overrideAction.disabled}>
      {overrideAction.label}
    </Button> : undefined;

  return <AdminDataTable label={label} rows={permissions} rowId={row => row.id} columns={columns} rowActions={rowActions}
    minWidth={720} emptyMessage="Нет данных о правах" loading={loading} error={error} onRetry={onRetry} />;
}
