import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Alert, Box, Button, Dialog, DialogContent, DialogTitle, IconButton, LinearProgress, ListSubheader, Stack, TextField, Typography } from '@mui/material';
import { CloseOutlined, SearchOutlined } from '@mui/icons-material';
import type { HeaderSearchTriggerProps } from '../shared/HeaderSearchTrigger';

export type SearchResult = { id: string; title: string; description?: string; icon?: ReactNode };
export type SearchGroup = { id: string; label: string; results: readonly SearchResult[] };

export type GlobalSearchProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  query: string;
  onQueryChange: (query: string) => void;
  groups: readonly SearchGroup[];
  onSelect: (result: SearchResult) => void;
  loading?: boolean;
  error?: string;
  shortcut?: 'control' | 'meta';
  renderTrigger?: (trigger: HeaderSearchTriggerProps) => ReactNode;
};

export function GlobalSearch({ open, onOpenChange, query, onQueryChange, groups, onSelect, loading, error, shortcut, renderTrigger }: GlobalSearchProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [activeId, setActiveId] = useState<string>();
  const visibleGroups = !loading && !error ? groups.filter(group => group.results.length > 0) : [];
  const results = visibleGroups.flatMap(group => group.results);
  const active = results.find(result => result.id === activeId) ?? results[0];
  const optionId = (result: SearchResult) => `${id}-option-${result.id}`;
  const currentOption = active ? optionId(active) : undefined;
  const focusAndOpen = () => { setActiveId(undefined); onOpenChange(true); };

  useEffect(() => {
    if (!shortcut) return;
    const handleShortcut = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat || event.shiftKey || event.altKey || event.key.toLowerCase() !== 'k') return;
      if (!(shortcut === 'meta' ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey)) return;
      if (!open && document.querySelector('[aria-modal="true"]:not([aria-hidden="true"])')) return;
      event.preventDefault();
      if (open) inputRef.current?.focus();
      else {
        setActiveId(undefined);
        onOpenChange(true);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [shortcut, open, onOpenChange]);

  useEffect(() => {
    if (open && currentOption) document.getElementById(currentOption)?.scrollIntoView({ block: 'nearest' });
  }, [open, currentOption]);

  function select(result: SearchResult) {
    onOpenChange(false);
    onSelect(result);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (!active || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      select(active);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      const index = results.indexOf(active);
      setActiveId(results[(index + direction + results.length) % results.length].id);
    }
  }

  return <>
    {renderTrigger ? renderTrigger({ onClick: focusAndOpen, shortcut }) : <Button startIcon={<SearchOutlined />} onClick={focusAndOpen} aria-haspopup="dialog"
      aria-keyshortcuts={shortcut ? (shortcut === 'meta' ? 'Meta+K' : 'Control+K') : undefined}>
      Поиск
    </Button>}
    <Dialog open={open} onClose={() => onOpenChange(false)} aria-labelledby={`${id}-title`} fullWidth maxWidth="sm">
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ pr: 1 }}>
        <DialogTitle id={`${id}-title`}>Глобальный поиск</DialogTitle>
        <IconButton aria-label="Закрыть" onClick={() => onOpenChange(false)}><CloseOutlined /></IconButton>
      </Stack>
      <DialogContent>
        <TextField label="Поиск по разделам" fullWidth autoFocus value={query} inputRef={inputRef}
          onChange={event => { setActiveId(undefined); onQueryChange(event.target.value); }} onKeyDown={onKeyDown}
          slotProps={{ htmlInput: { role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': !!results.length,
            'aria-controls': `${id}-results`, 'aria-activedescendant': currentOption } }} />
        {loading && <LinearProgress aria-label="Поиск…" sx={{ mt: 2 }} />}
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        {!loading && !error && !results.length && <Typography role="status" sx={{ mt: 2 }} color="text.secondary">
          {query.trim() ? 'Ничего не найдено' : 'Введите запрос'}
        </Typography>}
        <Box id={`${id}-results`} role="listbox" aria-label="Результаты поиска" hidden={!results.length}
          sx={{ maxHeight: 'min(320px, 42vh)', overflow: 'auto', mt: 1 }}>
          {visibleGroups.map(group => <Box role="group" key={group.id} aria-label={group.label}>
            <ListSubheader component="div" disableSticky aria-hidden>{group.label}</ListSubheader>
            {group.results.map(result => <Stack key={result.id} id={optionId(result)} role="option" direction="row" alignItems="center" gap={1}
              aria-selected={result.id === active?.id} onMouseDown={event => event.preventDefault()} onClick={() => select(result)}
              sx={{ p: 1, cursor: 'pointer', borderRadius: 1, overflowWrap: 'anywhere',
                '&[aria-selected="true"]': { bgcolor: 'action.selected' }, '&:hover': { bgcolor: 'action.hover' } }}>
              {result.icon && <Box aria-hidden>{result.icon}</Box>}
              <Box sx={{ minWidth: 0 }}>
                <Typography>{result.title}</Typography>
                {result.description && <Typography variant="caption" color="text.secondary">{result.description}</Typography>}
              </Box>
            </Stack>)}
          </Box>)}
        </Box>
      </DialogContent>
    </Dialog>
  </>;
}
