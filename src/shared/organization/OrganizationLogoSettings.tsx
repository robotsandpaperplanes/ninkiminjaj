import { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Paper, Stack, Typography } from '@mui/material';
import { Emergency } from '@mui/icons-material';
import type { LogoAsset } from '../../organization-logos';

const formats = ['image/svg+xml', 'image/png', 'image/tiff', 'image/jpeg'];
const maxBytes = 1024 * 1024;

export function OrganizationLogoSettings({ value, onChange, legacyName }: { value: LogoAsset | null; onChange: (value: LogoAsset | null) => boolean; legacyName?: string | null }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const version = useRef(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => () => { version.current += 1; }, []);

  function persist(asset: LogoAsset | null) {
    if (onChange(asset)) setError('');
    else setError('Не удалось сохранить логотип. Освободите место в хранилище браузера и повторите попытку.');
  }

  async function load(file?: File) {
    if (!file) return;
    const request = ++version.current;
    setError('');
    const type = file.type === 'image/x-tiff' || (!file.type && /\.tiff?$/i.test(file.name)) ? 'image/tiff' : file.type;
    if (!formats.includes(type) || !file.size || file.size > maxBytes) {
      setLoading(false);
      setError('Выберите SVG, PNG, TIFF или JPG размером до 1 МБ.');
      return;
    }
    setLoading(true);
    try {
      const source = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject();
        reader.onerror = reject;
        reader.readAsDataURL(type === file.type ? file : new Blob([file], { type }));
      });
      const image = new Image();
      image.src = source;
      await image.decode();
      if (request === version.current) persist({ name: file.name, size: file.size, source });
    } catch {
      if (request === version.current) setError(type === 'image/tiff' ? 'Браузер не может открыть этот TIFF-файл. Выберите SVG, PNG или JPG.' : 'Не удалось открыть изображение.');
    } finally {
      if (request === version.current) setLoading(false);
    }
  }

  return <Paper component="section" variant="outlined" sx={{ px: { xs: 2, sm: 3 }, pt: 2.5, pb: 1.5, minWidth: 0 }}>
    <Stack gap={1.5}>
      <Stack gap={1}>
        <Typography component="h2" variant="h6" sx={{ fontSize: 16, lineHeight: '24px' }}>Логотип</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ lineHeight: '16px' }}>Используется для оформления организации. Загрузите изображение и проверьте его на разных фонах.</Typography>
      </Stack>
      <Box onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); void load(event.dataTransfer.files[0]); }}
        sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
        {(['Светлый фон', 'Тёмный фон'] as const).map((title, index) => <Box key={title} role="group" aria-label={title} sx={{
          height: 120, minWidth: 0, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: 'minmax(0, 1fr)', placeItems: 'center', p: 2,
          border: '1px dashed', borderColor: index ? 'grey.700' : 'grey.300', bgcolor: index ? 'grey.800' : 'common.white', color: index ? 'grey.600' : 'grey.400', overflow: 'hidden',
        }}>
          {value ? <Box component="img" src={value.source} alt={`Логотип — ${title.toLowerCase()}`} sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} /> : <Emergency sx={{ fontSize: 76 }} />}
        </Box>)}
      </Box>
      <Stack direction="row" flexWrap="wrap" alignItems="center" gap={{ xs: .5, sm: 2.5 }} sx={{ mt: .5 }}>
        <Button onClick={() => inputRef.current?.click()} disabled={loading} sx={{ px: 0, textTransform: 'uppercase' }}>{value ? 'Заменить логотип' : 'Добавить логотип'}</Button>
        <input ref={inputRef} hidden type="file" aria-label="Логотип" accept={`${formats.join(',')},.tif,.tiff`} onChange={event => { void load(event.target.files?.[0]); event.target.value = ''; }} />
        <Typography variant="body2" color="text.secondary">SVG, PNG, TIFF, JPG • до 1 МБ</Typography>
        {value && <Button color="inherit" onClick={() => { version.current += 1; setLoading(false); persist(null); }}>Удалить</Button>}
        {loading && <CircularProgress size={18} aria-label="Загрузка логотипа" />}
      </Stack>
      {value && <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{value.name} · {Math.ceil(value.size / 1024)} КБ</Typography>}
      {!value && legacyName && <Typography variant="body2" color="text.secondary">{legacyName} · выберите файл повторно для предпросмотра.</Typography>}
      {error && <Alert severity="error">{error}</Alert>}
    </Stack>
  </Paper>;
}
