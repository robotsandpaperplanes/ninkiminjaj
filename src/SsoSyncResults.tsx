import { Fragment, useState } from 'react';
import { Alert, Box, Chip, Stack, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tabs, Typography } from '@mui/material';
import { SsoIcon, SsoOption, SsoRelation } from './SsoVisuals';
import { categoryLabels, directoryGroups, syncDate, targetTypes, type ChangeCategory, type SyncResult } from './sso-sync-model';

export default function SsoSyncResults({ result, mode, message }: { result: SyncResult; mode: 'preview' | 'success' | 'partial' | 'error'; message?: string }) {
  const [tab, setTab] = useState<ChangeCategory>('add');
  const rows = result.rows.filter(row => row.category === tab);
  return <Stack gap={2}>
    <Alert severity={mode === 'preview' ? 'info' : mode === 'success' ? 'success' : mode === 'partial' ? 'warning' : 'error'}>
      {mode === 'preview' ? 'Предварительный просмотр. Состав группы ещё не изменён. При применении записи с ошибками и без соответствия будут пропущены.' : message || 'Сохранённый результат демонстрационной операции'}
    </Alert>
    <Box><Typography variant="subtitle1">{result.rule.name}</Typography>
      <Box sx={{ mt: .5, mb: .5 }}><SsoRelation source={result.source} type={result.rule.targetType} target={`${targetTypes[result.rule.targetType]} «${result.target}»`} variant="body2" /></Box>
      <Typography variant="caption" color="text.secondary">{mode === 'preview' ? 'Проверено' : 'Дата выполнения'}: {syncDate(result.date)} · Смешанный режим · {result.rule.logic === 'and' ? 'И / AND' : 'ИЛИ / OR'}</Typography>
    </Box>
    <Stack direction="row" alignItems="center" gap={.75} useFlexGap flexWrap="wrap">
      {result.rule.conditions.map((condition, index) => <Fragment key={condition.id}>
        {index > 0 && <Chip variant="outlined" color="info" icon={<SsoIcon name={result.rule.logic} size={16} />} label={result.rule.logic === 'and' ? 'И / AND' : 'ИЛИ / OR'} sx={{ minHeight: 28, '& .MuiChip-icon': { ml: 1 }, '& .MuiChip-label': { px: 1 } }} />}
        <Chip variant="outlined" icon={<SsoIcon name={condition.type === 'group' ? 'people' : 'attribute'} size={16} />} sx={{ height: 'auto', minHeight: 28, maxWidth: '100%', '& .MuiChip-icon': { ml: 1 }, '& .MuiChip-label': { whiteSpace: 'normal', px: 1, py: .5, lineHeight: '20px', overflowWrap: 'anywhere' } }}
          label={condition.type === 'group' ? `Группа AD ${condition.operator === 'neq' ? '≠' : '='} ${directoryGroups.find(group => group.id === condition.groupId)?.name ?? condition.groupId}` : `${condition.attribute} ${condition.operator === 'eq' ? '=' : '≠'} ${condition.value}`} />
      </Fragment>)}
    </Stack>
    <Box>
      <Typography variant="subtitle1" sx={{ mb: 1 }}>Изменения</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Без изменений: {result.rows.filter(row => row.category === 'unchanged').length}. Ручные и другие сохранённые назначения не исключаются.</Typography>
      <Tabs value={tab} onChange={(_, value: ChangeCategory) => setTab(value)} variant="scrollable" scrollButtons="auto" aria-label="Категории изменений синхронизации" sx={{ borderBottom: 1, borderColor: 'divider' }}>
        {(['add', 'remove', 'missing', 'error'] as ChangeCategory[]).map(category => <Tab key={category} value={category} id={`sync-result-tab-${category}`} aria-controls={`sync-result-panel-${category}`} label={`${categoryLabels[category]} · ${result.rows.filter(row => row.category === category).length}`} />)}
      </Tabs>
      <TableContainer role="tabpanel" id={`sync-result-panel-${tab}`} aria-labelledby={`sync-result-tab-${tab}`}><Table size="small" aria-label="Изменения состава группы" sx={{ minWidth: rows.length ? 560 : 0, ...(rows.length ? { '& .MuiTableCell-root:nth-of-type(1)': { minWidth: 180 }, '& .MuiTableCell-root:nth-of-type(2)': { minWidth: 180 }, '& .MuiTableCell-root:nth-of-type(3)': { minWidth: 200 } } : {}), '& tbody .MuiTableCell-root': { verticalAlign: 'top', py: 1.25 } }}>
        <TableHead><TableRow><TableCell>Сотрудник</TableCell><TableCell>Назначение</TableCell><TableCell>Изменение</TableCell></TableRow></TableHead>
        <TableBody>{rows.map(row => <TableRow key={row.key}>
          <TableCell><Typography variant="body2" sx={{ minHeight: 24, display: 'flex', alignItems: 'center' }}>{row.name}</Typography><Typography variant="caption" color="text.secondary">{row.email}</Typography></TableCell>
          <TableCell><Typography variant="body2" sx={{ minHeight: 24, display: 'flex', alignItems: 'center' }}><SsoOption icon={result.rule.targetType}>{result.target}</SsoOption></Typography><Typography variant="caption" color="text.secondary">{targetTypes[result.rule.targetType]}</Typography></TableCell>
          <TableCell><Typography variant="body2" sx={{ minHeight: 24, display: 'flex', alignItems: 'center' }}>{categoryLabels[row.category]}</Typography><Typography variant="caption" color="text.secondary">{row.reason}</Typography></TableCell>
        </TableRow>)}{!rows.length && <TableRow><TableCell colSpan={3} sx={{ py: 3, textAlign: 'center', color: 'text.secondary' }}>В этой категории нет записей</TableCell></TableRow>}</TableBody>
      </Table></TableContainer>
    </Box>
  </Stack>;
}
