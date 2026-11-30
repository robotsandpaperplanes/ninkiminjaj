import type { TypographyVariantsOptions } from '@mui/material/styles';

export const sharedTypography: TypographyVariantsOptions = {
  fontFamily: 'Roboto, Arial, sans-serif', fontSize: 14,
  h4: { fontSize: 27, lineHeight: 1.25, fontWeight: 500, letterSpacing: '-.6px' },
  h6: { fontSize: 18, lineHeight: 1.4, fontWeight: 500 },
  subtitle1: { fontSize: 14, fontWeight: 500 },
  body2: { fontSize: 13, lineHeight: 1.5 },
  button: { textTransform: 'none', fontWeight: 500 },
};

// Existing component styles that differ from a complete MUI variant. These are
// partial styles on purpose: inherited properties keep their original behavior.
export const typographyRoles = {
  label: { fontSize: 14, lineHeight: '20px' },
  // MUI TableCell head already uses pxToRem(24); expose it for the live catalog.
  tableHeader: { fontSize: 12, fontWeight: 500, lineHeight: '1.5rem' },
  tableCell: { fontSize: 14 },
  chip: { fontSize: 11.5, fontWeight: 400 },
  navigationItem: { fontSize: 16, lineHeight: '32px', fontWeight: 400 },
  navigationHeading: { fontSize: 14, lineHeight: '20px', fontWeight: 500, letterSpacing: '.1px' },
} as const;

export const typographyVariants = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'subtitle1', 'subtitle2', 'body1', 'body2', 'button', 'caption', 'overline'] as const;
