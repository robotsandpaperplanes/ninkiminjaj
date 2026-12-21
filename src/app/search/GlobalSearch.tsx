import { useEffect, useId, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { alpha, Avatar, Box, ButtonBase, Dialog, IconButton, InputBase, ListItemButton, Stack, SvgIcon, Tooltip, Typography } from '@mui/material';
import { ArrowForwardOutlined, CancelOutlined, CloseOutlined, ExtensionOutlined, GroupsOutlined, PersonOutlineOutlined, ShieldOutlined, TuneOutlined } from '@mui/icons-material';
import { employeeInitials } from '../../employee-data';
import { useProductInstallation } from '../../on-prem/ProductInstallation';
import type { AdminRoute } from '../routes';
import { cloudSearchIndex, labSearchIndex, quickAccess, resultKey, searchCategories, type CloudSearchSources, type SearchResult } from './index';
import { highlightedParts, prepareSearch, searchResults, searchTerms } from './ranking';

const placeholder = 'Поиск по настройкам и контенту';
const iconByCategory = { settings: TuneOutlined, employees: PersonOutlineOutlined, groups: GroupsOutlined, roles: ShieldOutlined, content: ExtensionOutlined };
const overlaySelector = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]';
const expandedTrigger = '@media (min-width: 768px)';

function SearchIcon() {
  return <SvgIcon viewBox="0 -960 960 960" sx={{ fontSize: 22 }} aria-hidden="true">
    <path d="M784-120 532-372q-30 24-69 38t-83 14q-109 0-184.5-75.5T120-580q0-109 75.5-184.5T380-840q109 0 184.5 75.5T640-580q0 44-14 83t-38 69l252 252-56 56ZM380-400q75 0 127.5-52.5T560-580q0-75-52.5-127.5T380-760q-75 0-127.5 52.5T200-580q0 75 52.5 127.5T380-400Z" />
  </SvgIcon>;
}

function Key({ children }: { children: string }) {
  return <Box component="kbd" sx={{
    border: 1, borderColor: 'divider', borderRadius: 1, px: .625, py: .125,
    fontFamily: 'inherit', fontSize: '0.75rem', fontVariantNumeric: 'tabular-nums',
    lineHeight: 1.4, whiteSpace: 'nowrap', color: 'text.secondary',
  }}>{children}</Box>;
}

function Highlight({ value, terms }: { value: string; terms: readonly string[] }) {
  return highlightedParts(value, terms).map(({ text, match }, index) => match
    ? <Box component="mark" key={index} sx={{ borderRadius: .5, color: 'inherit', fontWeight: 700,
      bgcolor: theme => alpha(theme.palette.primary.main, .18) }}>{text}</Box>
    : text);
}

type Props = {
  mode: 'cloud' | 'on-prem-lab';
  cloud: CloudSearchSources;
  accountScenario: string;
  onNavigate: (route: AdminRoute) => void;
};

export default function GlobalSearch({ mode, cloud, accountScenario, onNavigate }: Props) {
  const { scenario } = useProductInstallation();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [mac] = useState(() => typeof navigator !== 'undefined' && /Mac|iPad|iPhone/.test(navigator.platform));
  const shortcut = mac ? '⌘ K' : 'Ctrl K';
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const terms = useMemo(() => searchTerms(query), [query]);
  const { employees, groups, multiGroups, roles, devices, canViewAudit } = cloud;
  const index = useMemo(() => mode === 'cloud' ? cloudSearchIndex({ employees, groups, multiGroups, roles, devices, canViewAudit })
    : labSearchIndex(scenario, accountScenario), [mode, employees, groups, multiGroups, roles, devices, canViewAudit, scenario, accountScenario]);
  const prepared = useMemo(() => prepareSearch(index), [index]);
  const results = useMemo(() => terms.length ? searchResults(prepared, terms) : quickAccess(index, mode), [index, mode, prepared, terms]);
  const grouped = new Map<string, SearchResult[]>();
  for (const result of results) {
    const label = terms.length ? searchCategories[result.category] : 'Быстрый доступ';
    const group = grouped.get(label);
    if (group) group.push(result);
    else grouped.set(label, [result]);
  }
  const displayed = Array.from(grouped.values()).flat();
  const selected = Math.min(active, displayed.length - 1);
  const optionId = (index: number) => `${id}-option-${index}`;
  const selectedId = selected >= 0 ? optionId(selected) : undefined;

  function show() {
    setQuery('');
    setActive(0);
    setOpen(true);
  }

  useEffect(() => {
    const handleShortcut = (event: globalThis.KeyboardEvent) => {
      const shortcutKey = event.key.toLowerCase() === 'k' || event.code === 'KeyK' && event.key.toLowerCase() === 'л';
      if (event.defaultPrevented || event.isComposing || event.repeat || !shortcutKey || event.shiftKey || event.altKey
        || !(mac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey)) return;
      if (!open && [...document.querySelectorAll(overlaySelector)].some(element =>
        element.getClientRects().length > 0 && !element.closest('[aria-hidden="true"]'))) return;
      event.preventDefault();
      if (open) input.current?.focus();
      else show();
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [mac, open]);

  useEffect(() => {
    if (open && selectedId) document.getElementById(selectedId)?.scrollIntoView({ block: 'nearest' });
  }, [open, selectedId, results]);

  function updateQuery(value: string) {
    setQuery(value);
    setActive(0);
  }

  function activate(result: SearchResult) {
    setOpen(false);
    if (result.route.mode === mode) onNavigate(result.route);
  }

  function navigateResults(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || !displayed.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      setActive((selected + direction + displayed.length) % displayed.length);
    } else if (event.key === 'Enter' && displayed[selected]) {
      event.preventDefault();
      activate(displayed[selected]);
    }
  }

  let optionIndex = 0;
  return <>
    <Tooltip title={`Поиск (${shortcut})`} describeChild disableInteractive>
      <ButtonBase type="button" aria-label="Глобальный поиск" aria-haspopup="dialog"
        aria-keyshortcuts={mac ? 'Meta+K' : 'Control+K'} onClick={show} sx={theme => ({
          width: 36, height: 36, px: 0, gap: 1,
          flexShrink: 0, justifyContent: 'center', border: 1, borderColor: 'divider',
          borderRadius: 1.5, color: 'text.secondary', bgcolor: 'action.hover',
          '&:hover': { bgcolor: 'action.selected', color: 'text.primary' },
          '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
          [expandedTrigger]: { width: 148, px: 1, justifyContent: 'flex-start' },
          [theme.breakpoints.up('lg')]: { width: 208 },
          [theme.breakpoints.up('xl')]: { width: 240 },
        })}>
        <SearchIcon />
        <Box sx={{ flex: 1, display: 'none', [expandedTrigger]: { display: 'flex' }, alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <Typography variant="body2">Поиск</Typography>
          <Key>{shortcut}</Key>
        </Box>
      </ButtonBase>
    </Tooltip>
    <Dialog open={open} onClose={() => setOpen(false)} maxWidth={false} fullWidth
      slotProps={{
        container: { sx: { alignItems: 'flex-start', boxSizing: 'border-box', height: '100dvh', pt: '80px', pb: { xs: 1.5, sm: 3 } } },
        paper: {
          'aria-label': 'Глобальный поиск',
          onFocus: (event: FocusEvent<HTMLElement>) => {
            const paper = event.currentTarget;
            if (event.target !== paper) return;
            // Let the dialog focus trap record the opener before moving focus to the input.
            queueMicrotask(() => { if (document.activeElement === paper) input.current?.focus(); });
          },
          sx: { width: 720, mx: { xs: 1.5, sm: 3 }, my: 0, maxWidth: 'calc(100% - 24px)', maxHeight: 'min(78dvh, 720px, 100%)', overflow: 'hidden' },
        },
      }}>
      <Stack direction="row" alignItems="center" gap={1.5} sx={{ flexShrink: 0, px: { xs: 2, sm: 2.5 }, minHeight: 66, borderBottom: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', color: 'text.secondary' }}><SearchIcon /></Box>
        <InputBase autoFocus inputRef={input} placeholder={placeholder} value={query} onChange={event => updateQuery(event.target.value)}
          sx={{ flex: 1, minWidth: 0, fontSize: { xs: '1rem', sm: '1.125rem' }, '& input::placeholder': { color: 'text.secondary', opacity: 1 } }}
          inputProps={{
            role: 'combobox', 'aria-label': placeholder, 'aria-expanded': !!displayed.length, 'aria-autocomplete': 'list',
            'aria-controls': displayed.length ? `${id}-results` : undefined, 'aria-activedescendant': selectedId,
            onKeyDown: navigateResults, autoComplete: 'off', spellCheck: false,
          }} />
        {query && <IconButton size="small" aria-label="Очистить запрос" onClick={() => { updateQuery(''); input.current?.focus(); }}><CancelOutlined fontSize="small" /></IconButton>}
        <Box aria-hidden="true" sx={{ display: { xs: 'none', sm: 'block' } }}><Key>Esc</Key></Box>
        <IconButton size="small" aria-label="Закрыть поиск" aria-keyshortcuts="Escape" onClick={() => setOpen(false)} sx={{ display: { xs: 'inline-flex', sm: 'none' } }}><CloseOutlined fontSize="small" /></IconButton>
      </Stack>
      <Box sx={{ overflowY: 'auto', overscrollBehavior: 'contain', minHeight: 0, px: 1, py: 1 }}>
        {displayed.length ? <Box role="listbox" id={`${id}-results`} aria-label="Результаты поиска">
          {Array.from(grouped, ([label, items]) => <Box role="group" key={label} aria-label={label} sx={{ '& + &': { mt: 1 } }}>
            <Typography aria-hidden="true" variant="caption" component="div" color="text.secondary" sx={{ px: 1.5, pt: .75, pb: .5, fontWeight: 600 }}>{label}</Typography>
            {items.map(result => {
              const index = optionIndex++;
              const Icon = iconByCategory[result.category];
              return <ListItemButton key={resultKey(result)} id={optionId(index)} role="option" aria-selected={selected === index}
                tabIndex={-1} selected={selected === index} onMouseDown={event => event.preventDefault()} onClick={() => activate(result)}
                sx={{ minHeight: 58, px: 1.5, py: .75, gap: 1.5, borderRadius: 1.25, alignItems: 'center', scrollMargin: '8px',
                  '&.Mui-selected': { bgcolor: 'action.selected', boxShadow: theme => `inset 2px 0 ${theme.palette.primary.main}` } }}>
                {result.category === 'employees'
                  ? <Avatar aria-hidden="true" src={result.avatar} sx={{ width: 30, height: 30, fontSize: '0.75rem', bgcolor: 'action.selected', color: 'text.primary' }}>{employeeInitials(result.title)}</Avatar>
                  : <Box sx={{ width: 30, display: 'flex', justifyContent: 'center', color: 'text.secondary', flexShrink: 0 }}><Icon fontSize="small" /></Box>}
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}><Highlight value={result.title} terms={terms} /></Typography>
                  {result.description && <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}><Highlight value={result.description} terms={terms} /></Typography>}
                  <Typography component="div" variant="caption" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}><Highlight value={result.location} terms={terms} /></Typography>
                </Box>
                <ArrowForwardOutlined aria-hidden="true" sx={{ fontSize: 16, color: 'text.secondary' }} />
              </ListItemButton>;
            })}
          </Box>)}
        </Box> : <Box role="status" sx={{ py: 4, px: 2, textAlign: 'center' }}>
          <Typography variant="subtitle1">Ничего не найдено</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>Попробуйте изменить запрос или использовать другое название.</Typography>
        </Box>}
      </Box>
      <Stack direction="row" spacing={2} sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', flexShrink: 0,
        px: 2.5, py: 1.25, borderTop: 1, borderColor: 'divider', color: 'text.secondary' }}>
        <Stack direction="row" spacing={.75} alignItems="center"><Key>↑ ↓</Key><Typography variant="caption">Навигация</Typography></Stack>
        <Stack direction="row" spacing={.75} alignItems="center"><Key>↵</Key><Typography variant="caption">Открыть</Typography></Stack>
        <Stack direction="row" spacing={.75} alignItems="center"><Key>Esc</Key><Typography variant="caption">Закрыть</Typography></Stack>
      </Stack>
    </Dialog>
  </>;
}
