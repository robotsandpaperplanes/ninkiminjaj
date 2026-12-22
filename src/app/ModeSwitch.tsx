import { useEffect, useState } from 'react';
import { Button, Divider, Menu, MenuItem, ListItemText } from '@mui/material';
import { CategoryOutlined, CheckOutlined, ExpandMoreOutlined } from '@mui/icons-material';

const modeLabels = { cloud: 'Cloud', 'on-prem': 'On-prem', 'on-prem-lab': 'On-prem lab' } as const;

type Mode = keyof typeof modeLabels;

export default function ModeSwitch({ mode, onChange, components, onComponents }: {
  mode: Mode;
  onChange: (mode: Mode) => void;
  components?: boolean;
  onComponents?: () => void;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  useEffect(() => { setAnchor(null); }, [mode, components]);
  return <>
    <Button color="inherit" variant="text" size="small" aria-label={components ? 'Компоненты' : 'Режим администрирования: ' + modeLabels[mode]} aria-haspopup="menu" aria-expanded={!!anchor} endIcon={<ExpandMoreOutlined sx={{ color: 'text.secondary' }} />} onClick={e => setAnchor(e.currentTarget)} sx={{ flexShrink: 0, px: 1, minHeight: 36, border: 0, boxShadow: 'none', bgcolor: 'transparent', '&:hover': { bgcolor: 'action.hover' }, '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 }, '&.Mui-disabled .MuiButton-endIcon svg': { color: 'action.disabled' } }}>
      {components ? 'Компоненты' : modeLabels[mode]}
    </Button>
    <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
      {(['cloud', 'on-prem', 'on-prem-lab'] as const).map(value => <MenuItem key={value} selected={!components && mode === value} onClick={() => { setAnchor(null); onChange(value); }}>
        <ListItemText>{modeLabels[value]}</ListItemText>
        {!components && mode === value && <CheckOutlined color="primary" fontSize="small" sx={{ ml: 2 }} />}
      </MenuItem>)}
      {onComponents && <Divider component="li" />}
      {onComponents && <MenuItem selected={components} onClick={() => { setAnchor(null); onComponents(); }}>
        <CategoryOutlined aria-hidden fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
        <ListItemText>Компоненты</ListItemText>
        {components && <CheckOutlined color="primary" fontSize="small" sx={{ ml: 2 }} />}
      </MenuItem>}
    </Menu>
  </>;
}
