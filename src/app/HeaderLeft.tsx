import { Stack } from '@mui/material';
import { AdminBrand } from '../shared/AdminBrand';
import type { AdminRoute } from './routes';
import ModeSwitch from './ModeSwitch';
import { openStorybook } from './storybook';

// One shared composition for Cloud, Standard On-Prem and LAB.
export default function HeaderLeft({ dark, mode, onModeChange, onNotice }: {
  dark: boolean;
  mode: AdminRoute['mode'];
  onNotice: (message: string) => void;
  onModeChange: (mode: AdminRoute['mode']) => void;
}) {
  return <Stack direction="row" alignItems="center" gap={1.5} sx={{ flex: 1, minWidth: 0 }}>
    <AdminBrand dark={dark} />
    <ModeSwitch mode={mode} onChange={onModeChange} onComponents={() => void openStorybook(onNotice)} />
  </Stack>;
}
