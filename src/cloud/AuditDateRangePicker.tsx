import { useContext, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Box, Button, IconButton, Popover, Stack, Typography } from '@mui/material';
import { CalendarMonthOutlined, ChevronLeftOutlined, ChevronRightOutlined } from '@mui/icons-material';
import { ModeVisibility } from '../app/ModeVisibility';

export type AuditDateRange = { from: string; to: string };

const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const calendarMonth = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const calendarDay = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'full', timeZone: 'UTC' });
const shortDay = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeZone: 'UTC' });
const todayFormat = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Europe/Moscow' });
const dayKey = (date: Date) => date.toISOString().slice(0, 10);
const asDate = (day: string) => new Date(day + 'T00:00:00Z');
const mondayOffset = (date: Date) => (date.getUTCDay() + 6) % 7;

function shiftDay(date: Date, days: number) {
  const shifted = new Date(date);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted;
}

export default function AuditDateRangePicker({ value, onChange }: { value: AuditDateRange; onChange: (range: AuditDateRange) => void }) {
  const visible = useContext(ModeVisibility);
  const labelId = useId();
  const valueId = useId();
  const panelId = useId();
  const today = todayFormat.format(new Date());
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [draft, setDraft] = useState(value);
  const [activeDay, setActiveDay] = useState(value.from || today);
  const [month, setMonth] = useState(() => asDate((value.from || today).slice(0, 7) + '-01'));
  const focusOnUpdate = useRef(false);
  const activeDayButton = useRef<HTMLButtonElement>(null);
  const open = visible && Boolean(anchor);
  const caption = value.from ? value.from === value.to ? shortDay.format(asDate(value.from))
    : `${shortDay.format(asDate(value.from))} – ${shortDay.format(asDate(value.to))}` : 'За всё время';
  const firstCell = shiftDay(month, -mondayOffset(month));
  const title = calendarMonth.format(month);

  useEffect(() => {
    if (open && focusOnUpdate.current && activeDayButton.current) {
      activeDayButton.current.focus();
      focusOnUpdate.current = false;
    }
  }, [activeDay, open]);

  function moveMonth(offset: number) {
    const next = new Date(month);
    next.setUTCMonth(next.getUTCMonth() + offset);
    setMonth(next);
    setActiveDay(dayKey(next));
  }

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, date: Date) {
    const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -mondayOffset(date), End: 6 - mondayOffset(date) }[event.key];
    if (offset === undefined) return;
    event.preventDefault();
    if (!offset) return;
    const next = dayKey(shiftDay(date, offset));
    focusOnUpdate.current = true;
    setMonth(asDate(next.slice(0, 7) + '-01'));
    setActiveDay(next);
  }

  function pick(day: string) {
    setActiveDay(day);
    setDraft(previous => !previous.from || previous.to ? { from: day, to: '' }
      : day < previous.from ? { from: day, to: previous.from } : { from: previous.from, to: day });
  }

  function apply(range: AuditDateRange) {
    onChange(range);
    setAnchor(null);
  }

  return <Stack gap={0.75} sx={{ minWidth: 0 }}>
    <Typography id={labelId} variant="body2" color="text.secondary">Период</Typography>
    <Button variant="outlined" color="inherit" aria-labelledby={`${labelId} ${valueId}`} aria-haspopup="dialog" aria-expanded={open}
      aria-controls={open ? panelId : undefined} startIcon={<CalendarMonthOutlined />}
      sx={{ justifyContent: 'flex-start', textAlign: 'left', minHeight: 40, px: 1.5, borderColor: 'divider', bgcolor: 'background.paper', typography: 'body2' }}
      onClick={event => {
        const day = value.from || today;
        setDraft(value);
        setMonth(asDate(day.slice(0, 7) + '-01'));
        setActiveDay(day);
        setAnchor(event.currentTarget);
      }}>
      <Box id={valueId} component="span" sx={{ whiteSpace: 'nowrap' }}>{caption}</Box>
    </Button>
    <Popover open={open} anchorEl={anchor} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      slotProps={{
        transition: { onEntered: () => activeDayButton.current?.focus() },
        paper: { id: panelId, role: 'dialog', 'aria-modal': true, 'aria-label': 'Выбор периода', sx: { mt: 0.5, width: 304, maxWidth: 'calc(100vw - 32px)', p: 1.5 } },
      }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <IconButton size="small" aria-label="Предыдущий месяц" onClick={() => moveMonth(-1)}><ChevronLeftOutlined /></IconButton>
        <Typography variant="subtitle2" aria-live="polite" sx={{ '::first-letter': { textTransform: 'uppercase' } }}>{title}</Typography>
        <IconButton size="small" aria-label="Следующий месяц" onClick={() => moveMonth(1)}><ChevronRightOutlined /></IconButton>
      </Stack>
      <Box role="group" aria-label={title} sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', rowGap: 0.25, mt: 0.75 }}>
        {weekdays.map(day => <Typography key={day} variant="caption" color="text.secondary" align="center" aria-hidden>{day}</Typography>)}
        {Array.from({ length: 42 }, (_, index) => {
          const date = shiftDay(firstCell, index);
          const day = dayKey(date);
          if (date.getUTCMonth() !== month.getUTCMonth()) return <Box key={day} />;
          const endpoint = day === draft.from || day === draft.to;
          const inside = !!draft.to && day > draft.from && day < draft.to;
          return <Button key={day} ref={day === activeDay ? activeDayButton : undefined} tabIndex={day === activeDay ? 0 : -1}
            aria-label={calendarDay.format(date)} aria-pressed={endpoint || inside} aria-current={day === today ? 'date' : undefined}
            size="small" variant={endpoint ? 'contained' : 'text'} color={endpoint ? 'primary' : 'inherit'} disableElevation
            sx={{ minWidth: 0, p: 0, height: 32, ...(inside && { bgcolor: 'action.selected', borderRadius: 0 }) }}
            onKeyDown={event => moveFocus(event, date)} onClick={() => pick(day)}>{date.getUTCDate()}</Button>;
        })}
      </Box>
      <Typography variant="caption" component="p" color="text.secondary" aria-live="polite" sx={{ mt: 1 }}>
        {draft.from && !draft.to ? 'Выберите дату окончания' : 'Выберите дату начала'}
      </Typography>
      <Stack direction="row" justifyContent="space-between" gap={1} sx={{ mt: 1 }}>
        <Button size="small" color="inherit" disabled={!value.from && !draft.from} onClick={() => apply({ from: '', to: '' })}>Сбросить</Button>
        <Button size="small" variant="contained" disabled={!draft.from} onClick={() => apply({ from: draft.from, to: draft.to || draft.from })}>Применить</Button>
      </Stack>
    </Popover>
  </Stack>;
}
