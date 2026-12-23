import { Box, Stack } from '@mui/material';

export function AdminBrand({ dark }: { dark: boolean }) {
  return <Stack direction="row" alignItems="center" spacing={1.25} sx={{ flexShrink: 0 }}>
    <Box component="img" src="/brand/mts-mark.svg" alt="" sx={{ width: 28, height: 28 }} />
    <Box component="img" src={dark ? '/brand/mts-link.svg' : '/brand/mts-link-dark.svg'} alt="МТС Линк"
      sx={{ height: 29, width: 56, display: { xs: 'none', sm: 'block' } }} />
  </Stack>;
}
