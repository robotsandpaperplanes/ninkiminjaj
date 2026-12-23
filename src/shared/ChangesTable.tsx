import { ArrowForwardOutlined } from '@mui/icons-material';
import { Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';

export type ChangesRow = Readonly<{ label: string; before: string; after: string; reduced?: boolean; field?: string }>;

export function ChangesTable({ rows, showArrow = false }: { rows: readonly ChangesRow[]; showArrow?: boolean }) {
  return <TableContainer component={Paper} variant="outlined">
    <Table aria-label={showArrow ? 'Изменения' : 'Изменения: сейчас и после'}>
      <TableHead><TableRow>
        <TableCell>Параметр</TableCell>
        <TableCell>{showArrow ? 'Было' : 'Сейчас'}</TableCell>
        {showArrow && <TableCell aria-hidden="true" sx={{ width: 40, px: 1 }} />}
        <TableCell>{showArrow ? 'Стало' : 'После'}</TableCell>
      </TableRow></TableHead>
      <TableBody>{rows.map((row, index) => <TableRow key={row.field ?? index}>
        <TableCell sx={{ overflowWrap: 'anywhere' }}>{row.label}</TableCell>
        <TableCell sx={{ overflowWrap: 'anywhere', color: 'text.secondary' }}>{row.before}</TableCell>
        {showArrow && <TableCell align="center" aria-hidden="true" sx={{ px: 1, color: 'text.secondary' }}>
          <ArrowForwardOutlined fontSize="small" sx={{ verticalAlign: 'middle' }} />
        </TableCell>}
        <TableCell sx={{ overflowWrap: 'anywhere', color: row.reduced ? 'warning.main' : undefined }}>{row.after}</TableCell>
      </TableRow>)}</TableBody>
    </Table>
  </TableContainer>;
}
