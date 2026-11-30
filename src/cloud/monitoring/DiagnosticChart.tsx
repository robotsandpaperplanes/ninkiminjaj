import { memo, useEffect, useId, useRef, useState } from 'react';
import { Box, Stack, Typography, useTheme } from '@mui/material';
import { timeLabel, type MonitoringSeries } from './model';

export default memo(function DiagnosticChart({ title, unit, series, showUnstable = false }: { title: string; unit: string; series: MonitoringSeries[]; showUnstable?: boolean }) {
  const theme = useTheme();
  const id = useId();
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  useEffect(() => {
    if (!container.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(200, entry.contentRect.width)));
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  const colors = [theme.palette.primary.main, theme.palette.warning.main, theme.palette.success.main];
  const points = series.flatMap(item => item.points);
  const values = points.flatMap(point => point.value === null ? [] : [point.value]);
  const times = points.map(point => Date.parse(point.at));
  const start = Math.min(...times), end = Math.max(...times);
  const max = Math.max(1, Math.ceil(Math.max(...values) * 1.1));
  const x = (at: string) => 58 + (Date.parse(at) - start) / Math.max(1, end - start) * (width - 78);
  const y = (value: number) => 168 - value / max * 140;
  const ticks = width < 430 ? 3 : 5;
  return <Box component="section" ref={container} sx={{ minWidth: 0 }} aria-labelledby={id}>
    <Typography id={id} component="h3" variant="subtitle2" sx={{ mb: 1 }}>{title} <Typography component="span" variant="caption" color="text.secondary">{unit}</Typography></Typography>
    {!values.length ? <Box sx={{ minHeight: 200, display: 'grid', placeItems: 'center', bgcolor: 'action.hover', borderRadius: 1 }}><Typography variant="body2" color="text.secondary">Данные недоступны для этой сессии</Typography></Box> : <>
      <Box component="svg" role="img" aria-label={`${title}, ${unit}`} viewBox={`0 0 ${width} 200`} sx={{ display: 'block', width: '100%', height: 200, color: 'text.secondary', overflow: 'hidden' }}>
        <title>{title}, {unit}. {timeLabel(new Date(start).toISOString())} — {timeLabel(new Date(end).toISOString())}</title>
        {[0, 1, 2, 3, 4].map(tick => <g key={tick}><line x1={58} x2={width - 20} y1={y(max * tick / 4)} y2={y(max * tick / 4)} stroke={theme.palette.divider} /><text x={50} y={y(max * tick / 4) + 4} textAnchor="end" fill="currentColor" fontSize={11}>{(max * tick / 4).toLocaleString('ru-RU', { maximumFractionDigits: 1 })}</text></g>)}
        {Array.from({ length: ticks }, (_, tick) => <text key={tick} x={58 + tick / (ticks - 1) * (width - 78)} y={191} textAnchor={tick === 0 ? 'start' : tick === ticks - 1 ? 'end' : 'middle'} fill="currentColor" fontSize={11}>{timeLabel(new Date(start + (end - start) * tick / (ticks - 1)).toISOString()).slice(0, 5)}</text>)}
        {series.map((item, index) => {
          let move = true;
          const path = item.points.map(point => { if (point.value === null) { move = true; return ''; } const command = move ? 'M' : 'L'; move = false; return `${command}${x(point.at)},${y(point.value)}`; }).join(' ');
          return <g key={item.id}><path d={path} fill="none" stroke={colors[index % colors.length]} strokeWidth={2} strokeLinejoin="round" />{item.points.map((point, i) => point.value !== null && <circle key={i} cx={x(point.at)} cy={y(point.value)} r={showUnstable && point.unstable ? 3 : 2} fill={showUnstable && point.unstable ? theme.palette.error.main : colors[index % colors.length]}><title>{item.label} · {timeLabel(point.at)} · {point.value} {unit}</title></circle>)}</g>;
        })}
      </Box>
      <Stack direction="row" gap={2} useFlexGap flexWrap="wrap" sx={{ mt: .5 }}>{[...series.map((item, index) => ({ label: item.label, color: colors[index % colors.length] })), ...(showUnstable ? [{ label: 'RTT: нестабильно', color: theme.palette.error.main }] : [])].map(item => <Stack key={item.label} direction="row" alignItems="center" gap={1}><Box sx={{ width: 20, height: 3, borderRadius: 1, bgcolor: item.color }} /><Typography variant="caption">{item.label}</Typography></Stack>)}</Stack>
    </>}
  </Box>;
});
