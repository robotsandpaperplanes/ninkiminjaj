import { Box, Stack, Typography } from '@mui/material';
import type { Theme } from '@mui/material/styles';
import type { ReactNode } from 'react';

const icons = {
  sync: new URL('./icons/sync_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', import.meta.url).href,
  syncProblem: new URL('./icons/sync_problem_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', import.meta.url).href,
  warning: new URL('./icons/warning_outline.svg', import.meta.url).href,
  token: new URL('./icons/token_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', import.meta.url).href,
  people: new URL('./icons/group_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', import.meta.url).href,
  groupAdd: new URL('./icons/group_add_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', import.meta.url).href,
  group: new URL('./icons/combine_columns_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', import.meta.url).href,
  channel: new URL('./icons/group_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 (1) 1.svg', import.meta.url).href,
  chat: new URL('./icons/forum 2.svg', import.meta.url).href,
  directory: new URL('./icons/dns 2.svg', import.meta.url).href,
  attribute: new URL('./icons/database_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', import.meta.url).href,
  and: new URL('./icons/join_inner_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', import.meta.url).href,
  or: new URL('./icons/join_24dp_E3E3E3_FILL1_wght400_GRAD0_opsz24 1.svg', import.meta.url).href,
  relation: new URL('./icons/arrow_forward.svg', import.meta.url).href,
};

export function SsoIcon({ name, size = 18, className }: { name: keyof typeof icons; size?: number; className?: string }) {
  // Match the existing supplied-asset mask pattern without changing the SVG artwork.
  return <Box component="span" aria-hidden="true" className={className} data-sso-icon={name} sx={{
    display: 'inline-block', width: size, height: size, flexShrink: 0, verticalAlign: 'middle',
    bgcolor: 'currentColor', maskImage: `url("${icons[name]}")`, maskSize: 'contain', maskPosition: 'center', maskRepeat: 'no-repeat',
  }} />;
}

export function SsoOption({ icon, children }: { icon: keyof typeof icons; children: ReactNode }) {
  return <Stack component="span" direction="row" alignItems="center" gap={1} sx={{ minWidth: 0 }}><SsoIcon name={icon} /><Box component="span">{children}</Box></Stack>;
}

export function SsoRelation({ source, target, type, variant = 'caption' }: { source: string; target: string; type: 'group' | 'channel' | 'chat'; variant?: 'caption' | 'body2' }) {
  return <Stack direction="row" alignItems="flex-start" useFlexGap flexWrap="wrap" gap={.75} sx={{ color: 'text.secondary', minWidth: 0 }}>
    <Stack component="span" direction="row" alignItems="flex-start" gap={.75} sx={{ minWidth: 0 }}>
      <Box component="span" sx={{ display: 'inline-flex', pt: .25 }}><SsoIcon name="directory" size={16} /></Box>
      <Typography component="span" variant={variant} sx={{ overflowWrap: 'anywhere' }}>{source}</Typography>
    </Stack>
    <Box component="span" sx={{ display: 'inline-flex', pt: .25 }}><SsoIcon name="relation" size={16} /></Box>
    <Stack component="span" direction="row" alignItems="flex-start" gap={.75} sx={{ minWidth: 0 }}>
      <Box component="span" sx={{ display: 'inline-flex', pt: .25 }}><SsoIcon name={type} size={16} /></Box>
      <Typography component="span" variant={variant} sx={{ overflowWrap: 'anywhere' }}>{target}</Typography>
    </Stack>
  </Stack>;
}

export const ssoInsetDivider = {
  position: 'relative',
  '&::before': { content: '""', position: 'absolute', top: 0, left: (theme: Theme) => theme.spacing(2.5), right: 0, borderTop: 1, borderColor: 'divider' },
} as const;
