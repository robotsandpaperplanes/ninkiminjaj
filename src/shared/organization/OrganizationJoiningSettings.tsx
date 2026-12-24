import { useState } from 'react';
import { Alert, Box, FormControlLabel, Paper, Switch, Tooltip, Typography } from '@mui/material';

export function OrganizationJoiningSettings({ domainJoining, mailDomain, onChange }: { domainJoining: boolean; mailDomain: string; onChange: (value: boolean) => boolean }) {
  const [error, setError] = useState(false);
  const domainLabel = `Разрешать добавляться сотрудникам с почтовым доменом @${mailDomain}`;
  const passwordLabel = 'Защитить ссылку-приглашение паролем';
  const rowSx = {
    m: 0, width: '100%', minHeight: 56, pl: { xs: 2, sm: 3 }, pr: { xs: 1, sm: 1.5 }, py: 1,
    alignItems: 'center', justifyContent: 'space-between', gap: 1,
    '& .MuiFormControlLabel-label': { flex: 1, minWidth: 0 }, '& .MuiSwitch-root': { flexShrink: 0 },
  };
  return <Paper component="section" variant="outlined" sx={{ minWidth: 0, overflow: 'hidden' }}>
    <Typography component="h2" variant="h6" sx={{ px: { xs: 2, sm: 3 }, pt: 2.5, pb: 1.25, fontSize: 16, lineHeight: '24px' }}>Добавление в организацию</Typography>
    <Box sx={{ position: 'relative', '&::after': { content: '""', position: 'absolute', bottom: 0, left: { xs: 16, sm: 24 }, right: 0, borderBottom: '1px solid', borderColor: 'divider', pointerEvents: 'none' } }}>
      <FormControlLabel labelPlacement="start" sx={{ ...rowSx, minHeight: 80, alignItems: 'flex-start', '&:hover': { bgcolor: 'action.hover' } }}
        label={<Typography component="span" sx={{ lineHeight: 1.75, overflowWrap: 'anywhere' }}>Разрешать добавляться сотрудникам с почтовым доменом<br />@{mailDomain}</Typography>}
        control={<Switch checked={domainJoining} onChange={event => setError(!onChange(event.target.checked))}
          slotProps={{ input: { role: 'switch', 'aria-label': domainLabel } }} />} />
    </Box>
    <Tooltip describeChild title="Защита паролем недоступна для демонстрационных ссылок.">
      <Box role="group" tabIndex={0} aria-label={passwordLabel} sx={{ '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '-2px' } }}>
        <FormControlLabel disabled labelPlacement="start" sx={rowSx}
          label={<Typography component="span" color="text.primary">{passwordLabel}</Typography>}
          control={<Switch checked={false} disabled slotProps={{ input: { role: 'switch', 'aria-label': passwordLabel } }} />} />
      </Box>
    </Tooltip>
    {error && <Alert severity="error" sx={{ mx: { xs: 2, sm: 3 }, mb: 2 }}>Не удалось сохранить изменения.</Alert>}
  </Paper>;
}
