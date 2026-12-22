import { Box, Stack } from '@mui/material';
import type { AdminRoute } from './routes';
import ModeSwitch from './ModeSwitch';

// One shared composition for Cloud, Standard On-Prem and LAB.
export default function HeaderLeft({ dark, mode, onModeChange, components, onComponents }: {
  dark: boolean;
  mode: AdminRoute['mode'];
  components?: boolean;
  onComponents?: () => void;
  onModeChange: (mode: AdminRoute['mode']) => void;
}) {
  return <Stack direction="row" alignItems="center" gap={1.5} sx={{ flex: 1, minWidth: 0 }}>
    <Stack direction="row" alignItems="center" spacing={1.25} sx={{ flexShrink: 0 }}>
      <Box component="img" src="/brand/mts-mark.svg" alt="" sx={{ width: 28, height: 28 }} />
      <Box component="img" src={dark ? '/brand/mts-link.svg' : '/brand/mts-link-dark.svg'} alt="МТС Линк" sx={{ height: 29, width: 56, display: { xs: 'none', sm: 'block' } }} />
    </Stack>
    <ModeSwitch mode={mode} onChange={onModeChange} components={components} onComponents={onComponents} />
  </Stack>;
}
