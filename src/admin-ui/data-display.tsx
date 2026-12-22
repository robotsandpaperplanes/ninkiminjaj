import { type ReactNode } from 'react';
import { Alert, Box, Checkbox, LinearProgress, Paper, Stack, Table, TableBody, TableCell, TableContainer,
  TableHead, TablePagination, TableRow, TableSortLabel, TextField, Typography } from '@mui/material';

export type TableColumn<Row> = {
  id: string;
  header: string;
  cell: (row: Row) => ReactNode;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
};

export type TableSort = { column: string; direction: 'asc' | 'desc' };

export type TablePaginationState = {
  page: number;
  pageSize: number;
  total: number;
  pageSizes?: readonly number[];
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
};

export type TableSelection<Row> = {
  selected: ReadonlySet<string>;
  label: (row: Row) => string;
  isSelectable?: (row: Row) => boolean;
  onChange: (selected: ReadonlySet<string>) => void;
};

export type AdminDataTableProps<Row> = {
  label: string;
  rows: readonly Row[];
  rowId: (row: Row) => string;
  columns: readonly TableColumn<Row>[];
  sort?: TableSort;
  onSortChange?: (sort: TableSort) => void;
  filter?: { value: string; onChange: (value: string) => void; label?: string };
  filters?: ReactNode;
  pagination?: TablePaginationState;
  selection?: TableSelection<Row>;
  rowActions?: (row: Row) => ReactNode;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  emptyMessage?: string;
  noResultsMessage?: string;
  minWidth?: number;
};

export function AdminDataTable<Row>({ label, rows, rowId, columns, sort, onSortChange, filter, filters, pagination,
  selection, rowActions, loading, error, onRetry, emptyMessage = 'Нет записей', noResultsMessage = 'Ничего не найдено',
  minWidth = 480 }: AdminDataTableProps<Row>) {
  const visibleRows = !loading && !error ? rows : [];
  const selectable = selection ? visibleRows.filter(row => selection.isSelectable?.(row) ?? true).map(rowId) : [];
  const selectedCount = selectable.filter(id => selection?.selected.has(id)).length;
  const allSelected = selectable.length > 0 && selectedCount === selectable.length;
  const partiallySelected = selectedCount > 0 && !allSelected;

  function setSelected(ids: readonly string[], checked: boolean) {
    if (!selection) return;
    const updated = new Set(selection.selected);
    for (const id of ids) {
      if (checked) updated.add(id);
      else updated.delete(id);
    }
    selection.onChange(updated);
  }

  return <Stack gap={2} sx={{ minWidth: 0 }}>
    {(filter || filters) && <Stack direction={{ xs: 'column', sm: 'row' }} gap={1} alignItems={{ sm: 'center' }}>
      {filter && <TextField size="small" type="search" label={filter.label ?? 'Поиск по таблице'} value={filter.value}
        onChange={event => filter.onChange(event.target.value)} />}
      {filters}
    </Stack>}
    {error && <Alert severity="error" action={onRetry && <Box component="button" type="button" onClick={onRetry}
      sx={{ typography: 'body2', color: 'inherit', bgcolor: 'transparent', border: 0, textDecoration: 'underline', cursor: 'pointer' }}>Повторить</Box>}>{error}</Alert>}
    <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
      {loading && <LinearProgress aria-label="Загрузка записей" />}
      <TableContainer role="region" aria-label="Область прокрутки таблицы" tabIndex={0} sx={{ outlineOffset: '-2px !important' }}>
        <Table size="small" aria-label={label} aria-busy={loading} sx={{ minWidth }}>
          <TableHead><TableRow>
            {selection && <TableCell padding="checkbox" scope="col">
              <Checkbox checked={allSelected} indeterminate={partiallySelected} disabled={!selectable.length}
                onChange={(_, checked) => setSelected(selectable, checked)}
                slotProps={{ input: {
                  'aria-label': 'Выбрать строки на странице',
                  ref: (element: HTMLInputElement | null) => { if (element) element.indeterminate = partiallySelected; },
                } }} />
            </TableCell>}
            {columns.map(column => <TableCell key={column.id} align={column.align} scope="col"
              sortDirection={sort?.column === column.id ? sort.direction : false}>
              {column.sortable && onSortChange
                ? <TableSortLabel active={sort?.column === column.id} direction={sort?.column === column.id ? sort.direction : 'asc'}
                    disabled={loading} onClick={() => onSortChange({ column: column.id, direction: sort?.column === column.id && sort.direction === 'asc' ? 'desc' : 'asc' })}>
                    {column.header}
                  </TableSortLabel>
                : column.header}
            </TableCell>)}
            {rowActions && <TableCell scope="col" align="right">Действия</TableCell>}
          </TableRow></TableHead>
          <TableBody>
            {visibleRows.map(row => {
              const id = rowId(row);
              const selected = selection?.selected.has(id) ?? false;
              return <TableRow hover key={id} selected={selected}>
                {selection && <TableCell padding="checkbox"><Checkbox checked={selected} disabled={selection.isSelectable?.(row) === false}
                  onChange={(_, checked) => setSelected([id], checked)} slotProps={{ input: { 'aria-label': selection.label(row) } }} /></TableCell>}
                {columns.map(column => <TableCell key={column.id} align={column.align}>{column.cell(row)}</TableCell>)}
                {rowActions && <TableCell align="right">{rowActions(row)}</TableCell>}
              </TableRow>;
            })}
            {!visibleRows.length && <TableRow><TableCell colSpan={columns.length + Number(!!selection) + Number(!!rowActions)} sx={{ textAlign: 'center', py: 4 }}>
              <Typography color="text.secondary">
                {loading ? 'Загрузка…' : error ? 'Записи недоступны' : filter?.value.trim() ? noResultsMessage : emptyMessage}
              </Typography>
            </TableCell></TableRow>}
          </TableBody>
        </Table>
      </TableContainer>
      {pagination && <TablePagination component="div" count={pagination.total} page={pagination.page} rowsPerPage={pagination.pageSize}
        rowsPerPageOptions={pagination.onPageSizeChange ? [...(pagination.pageSizes ?? [pagination.pageSize])] : []}
        onPageChange={(_, page) => pagination.onPageChange(page)}
        onRowsPerPageChange={event => pagination.onPageSizeChange?.(Number(event.target.value))}
        disabled={loading || Boolean(error)} labelRowsPerPage="Строк на странице"
        labelDisplayedRows={({ from, to, count }) => count < 0 ? `${from}–${to}` : `${from}–${to} из ${count}`}
        getItemAriaLabel={type => ({ first: 'Первая страница', previous: 'Предыдущая страница', next: 'Следующая страница', last: 'Последняя страница' }[type])}
        sx={{ '& .MuiTablePagination-toolbar': { flexWrap: 'wrap' }, '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': { my: 1 } }} />}
    </Paper>
  </Stack>;
}
