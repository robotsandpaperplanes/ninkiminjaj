import ServerPageLayout from './ServerPageLayout';
import { productTableDensity } from './AdministrationShared';
import { useContext, useEffect, useId, useRef, useState } from 'react';
import { Alert, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Checkbox, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, Tab, TextField, Typography } from '@mui/material';
import { DemoControls, FeatureVisible, FileField, useStoredState } from './shared';
import { changeDomain } from './product-admin-model';
import { isProductSection, productAvailability, productNames, productPages, productSeed, restoreProduct, type Product, type ProductPage, type ProductSection, type InstallationScenario } from './product-admin-model';
import { inventory, searchableResourceTabs } from './product-admin-catalog';
import { useProductInstallation } from './ProductInstallation';
import type { OnPremSection } from '../app/routes';

const scenarios: [string, string][] = [['full', 'Все продукты · пример установки'], ['reduced', 'Без Досок и Почты / Календаря · пример'], ['mail-outage', 'Недоступна админка Почты'], ['storage-outage', 'Недоступен Диск / Документы']];

export default function ProductAdministration({ product, section, resourceId, onCloseResource }: {
  product: Product; section: OnPremSection; resourceId?: string; onCloseResource?: () => void;
}) {
  const visible = useContext(FeatureVisible);
  const { scenario, setScenario } = useProductInstallation();
  const status = productAvailability(scenario, product);
  const matchingSection = isProductSection(section) && productPages[section].product === product ? section : null;
  const [lastSection, setLastSection] = useState<ProductSection>(() => matchingSection || Object.keys(productPages).find(key => productPages[key as ProductSection].product === product) as ProductSection);
  if (matchingSection && matchingSection !== lastSection) setLastSection(matchingSection);
  const pageSection = matchingSection || lastSection;
  const page: ProductPage = productPages[pageSection];
  const [state, setState] = useStoredState(`mts-link-on-prem-${product}-administration-v1`, productSeed, restoreProduct);
  const [tabs, setTabs] = useState<Record<string, number>>({});
  const linkedTab = searchableResourceTabs[pageSection];
  const linkedDetail = resourceId && matchingSection && linkedTab && status.installed && status.available
    ? inventory(pageSection, linkedTab).rows.find(([name]) => name === resourceId) : undefined;
  const tabIndex = linkedTab && linkedDetail ? page.tabs.indexOf(linkedTab) : tabs[pageSection] || 0;
  const tab = page.tabs[tabIndex];
  const data = inventory(pageSection, tab);
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [localDialog, setDialog] = useState<'add' | 'remove' | 'detail' | 'import' | null>(null);
  const dialog = linkedDetail ? 'detail' : localDialog;
  const closeDialog = () => {
    setDialog(null);
    if (linkedDetail) { setTabs(previous => ({ ...previous, [pageSection]: tabIndex })); onCloseResource?.(); }
  };
  const [domain, setDomain] = useState('');
  const [detail, setDetail] = useState<string[]>([]);
  const [file, setFile] = useState<{ name: string; size: number } | null>(null);
  const [error, setError] = useState('');
  const [result, setResult] = useState('');
  const [failure, setFailure] = useState(false);
  const [load, setLoad] = useState<'ready' | 'loading' | 'error'>('ready');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const id = useId();
  useEffect(() => { setSearch(''); setOffset(0); setDialog(null); setError(''); setResult(''); }, [pageSection, tabIndex]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => { setDialog(null); }, [scenario]);
  const domains = pageSection === 'boards-domains';
  const rows = domains ? state.domains.map(name => [name, 'Демо-организация']) : data.rows;
  const filtered = rows.filter(row => row.join(' ').toLocaleLowerCase('ru').includes(search.toLocaleLowerCase('ru')));
  const canChange = visible && status.installed && status.available && load === 'ready';
  function open(kind: typeof dialog, value = '') { setDomain(value); setError(''); setDialog(kind); }
  function commit() {
    if (!canChange) return;
    const name = domain.trim();
    if (!name) { setError('Укажите домен для демонстрации.'); return; }
    if (dialog === 'add' && state.domains.includes(name)) { setError('Этот домен уже есть в макете.'); return; }
    setState(previous => changeDomain(previous, name, dialog === 'remove', failure));
    if (failure) { setError('Ошибка имитации. Домен не изменён. Повторите без сценария ошибки.'); return; }
    setResult(dialog === 'remove' ? 'Домен удалён из макета.' : 'Домен добавлен в макет.');
    setOffset(0); setDialog(null);
  }
  function refresh() {
    if (timer.current) clearTimeout(timer.current);
    setLoad('loading');
    timer.current = setTimeout(() => setLoad(failure ? 'error' : 'ready'), 500);
  }
  const controls = <DemoControls scenario={scenario} scenarios={scenarios} onChange={value => setScenario(value as InstallationScenario)} onReset={() => { setState(productSeed()); setResult(''); setError(''); setDialog(null); setFailure(false); setLoad('ready'); if (timer.current) clearTimeout(timer.current); }} />;
  return <ServerPageLayout title={page.title} caption={productNames[product]}
    tabs={status.installed && status.available ? {
      value: tabIndex, onChange: (_, value: number) => setTabs(previous => ({ ...previous, [pageSection]: value })),
      'aria-label': `Функции: ${page.title}`,
      children: page.tabs.map((label, index) => <Tab key={label} id={`${id}-tab-${index}`} aria-controls={`${id}-panel`} label={label} />),
    } : undefined}
    legacyTabs={{ variant: 'scrollable', scrollButtons: 'auto', sx: { mb: 2 } }}>
    <Stack gap={2}>
      {!status.installed ? <Alert severity="info">Продукт не установлен в выбранном примере конфигурации. Прямая ссылка сохранена; действия недоступны.</Alert> : !status.available ? <Alert severity="error">Продукт установлен, но его администрирование недоступно. Остальные доступные продукты и общие разделы продолжают работать. Смените сценарий для повторной проверки.</Alert> : <>
        <Stack role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${tabIndex}`} gap={2}>
          <Typography>{data.description}</Typography>
          {pageSection === 'boards-import' ? <Paper variant="outlined" sx={{ p: 3 }}><Stack alignItems="flex-start" gap={2}><Typography variant="h6">Загрузить аккаунты</Typography><Typography>Выбор CSV не запускает импорт. Схема столбцов не предоставлена.</Typography><Button variant="outlined" onClick={() => { setFile(null); open('import'); }}>Выбрать CSV</Button><Chip label="Импорт ожидает спецификацию" /></Stack></Paper> : <>
            <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} alignItems={{ sm: 'center' }}>
              <TextField size="small" label="Поиск в списке" value={search} onChange={event => { setSearch(event.target.value); setOffset(0); }} sx={{ flex: 1, maxWidth: 400 }} />
              <Button onClick={refresh} disabled={load === 'loading'}>Обновить демоданные</Button>
              {domains && <Button variant="contained" disabled={!canChange} onClick={() => open('add')}>Добавить домен (демо)</Button>}
            </Stack>
            {load === 'loading' ? <Stack direction="row" gap={2} role="status"><CircularProgress size={22} /><Typography>Загрузка демоданных…</Typography></Stack> : load === 'error' ? <Alert severity="error" action={<Button color="inherit" onClick={refresh}>Повторить</Button>}>Не удалось получить демоданные. Отключите имитацию ошибки и повторите загрузку.</Alert> : <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
              <TableContainer><Table size="small" aria-label={`${productNames[product]}: ${tab}`} sx={{ ...productTableDensity, minWidth: 560 }}><TableHead><TableRow>{data.columns.map(label => <TableCell key={label}>{label}</TableCell>)}<TableCell>Действия</TableCell></TableRow></TableHead><TableBody>
                {filtered.slice(offset * 10, offset * 10 + 10).map(row => <TableRow key={row.join('|')}>
                  {row.map((cell, cellIndex) => <TableCell key={cellIndex} sx={{ overflowWrap: 'anywhere' }}>{cell}</TableCell>)}
                  <TableCell><Stack direction="row" gap={1}><Button size="small" aria-label={`Подробнее: ${row[0]}`} onClick={() => { setDetail(row); open('detail'); }}>Подробнее</Button>{domains && <Button size="small" color="error" aria-label={`Удалить домен: ${row[0]}`} onClick={() => open('remove', row[0])}>Удалить</Button>}</Stack></TableCell>
                </TableRow>)}
                {!filtered.length && <TableRow><TableCell colSpan={data.columns.length + 1}><Typography sx={{ py: 3 }}>{search ? 'Ничего не найдено. Измените поисковый запрос.' : rows.length ? 'Список пуст.' : domains ? 'Домены не добавлены.' : 'Данные продукта не подключены. Пустой список не подтверждает отсутствие объектов в продукте.'}</Typography></TableCell></TableRow>}
              </TableBody></Table></TableContainer>
              <TablePagination component="div" count={filtered.length} page={Math.min(offset, Math.max(0, Math.ceil(filtered.length / 10) - 1))} onPageChange={(_, value) => setOffset(value)} rowsPerPage={10} rowsPerPageOptions={[10]} labelRowsPerPage="Строк на странице" labelDisplayedRows={({ from, to, count }) => `${from}–${to} из ${count}`} getItemAriaLabel={type => type === 'next' ? 'Следующая страница' : 'Предыдущая страница'} />
            </Paper>}
          </>}
          {result && <Alert severity="success" closeText="Закрыть" onClose={() => setResult('')}>{result}</Alert>}
          {domains && !!state.history.length && <Paper variant="outlined" sx={{ p: 2 }}><Typography variant="h6">История доменов · имитация</Typography>{state.history.map((entry, index) => <Typography key={index} variant="body2" sx={{ mt: 1, overflowWrap: 'anywhere' }}>{entry.action} · {entry.object} · {new Date(entry.date).toLocaleString('ru-RU')} · {entry.result}</Typography>)}</Paper>}
        </Stack>
        <FormControlLabel control={<Checkbox checked={failure} onChange={event => setFailure(event.target.checked)} />} label="Имитировать ошибку загрузки и изменения демоданных" />
      </>}
    </Stack>
    {controls}
    <Dialog open={!!dialog && visible && status.installed && status.available} onClose={closeDialog} fullWidth maxWidth={false} aria-labelledby={`${id}-dialog-title`} slotProps={{ paper: { sx: { width: 780, maxWidth: 'calc(100% - 32px)', maxHeight: 'calc(100dvh - 80px)', my: '40px' } } }}>
      <DialogTitle id={`${id}-dialog-title`}>{dialog === 'add' ? 'Добавить домен в макет' : dialog === 'remove' ? 'Удалить домен из макета?' : dialog === 'import' ? 'Импорт участников из CSV' : 'Сведения · демонстрационные данные'}</DialogTitle>
      <DialogContent dividers><Stack gap={2}>
        {dialog === 'add' && <><Typography>Организация: Демо-организация Досок</Typography><TextField autoFocus label="Домен" value={domain} onChange={event => setDomain(event.target.value)} helperText="Имитация не проверяет правила реального продукта." /></>}
        {dialog === 'remove' && <Alert severity="warning">Домен {domain} будет удалён из демо-организации Досок. Подтвердите изменение.</Alert>}
        {dialog === 'detail' && <>{data.columns.map((label, index) => <Typography key={label} sx={{ overflowWrap: 'anywhere' }}><strong>{label}:</strong> {(linkedDetail ?? detail)[index]}</Typography>)}</>}
        {dialog === 'import' && <><FileField label="Файл CSV" accept=".csv,text/csv" filename={file?.name} onFile={selected => { setError(''); if (!/\.csv$/i.test(selected.name)) { setFile(null); setError('Выберите файл с расширением .csv. Проверка содержимого недоступна без схемы CSV.'); return; } setFile({ name: selected.name, size: selected.size }); }} />{file && <Typography sx={{ overflowWrap: 'anywhere' }}>{file.name} · {file.size} байт</Typography>}</>}
        {error && <Alert severity="error">{error}</Alert>}
      </Stack></DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}><Button onClick={closeDialog}>{dialog === 'detail' || dialog === 'import' ? 'Закрыть' : 'Отмена'}</Button>{(dialog === 'add' || dialog === 'remove') && <Button variant="contained" color={dialog === 'remove' ? 'error' : 'primary'} disabled={!domain.trim() || !canChange} onClick={commit}>{dialog === 'remove' ? 'Удалить (демо)' : 'Добавить (демо)'}</Button>}{dialog === 'import' && <Button disabled>Импорт недоступен: нет схемы CSV</Button>}</DialogActions>
    </Dialog>
  </ServerPageLayout>;
}
