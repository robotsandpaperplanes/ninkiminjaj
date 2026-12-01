import type { ReactNode } from 'react';
import { Chip, Paper, Stack, Typography } from '@mui/material';
import { CheckCircleOutline, ErrorOutline, HelpOutline, InfoOutlined, WarningAmberOutlined } from '@mui/icons-material';
import type { Severity } from './dashboard-model';
export function StatusIcon({ severity }: { severity: Severity }) { const Icon = {success:CheckCircleOutline,error:ErrorOutline,warning:WarningAmberOutlined,info:InfoOutlined,default:HelpOutline}[severity]; return <Icon fontSize="small" sx={{ color: severity === 'default' ? 'text.secondary' : `${severity}.main` }} />; }
export function Status({ severity, label }: { severity: Severity; label: string }) { return <Chip icon={<StatusIcon severity={severity} />} color={severity} size="small" variant="outlined" label={label} sx={{ maxWidth:'100%', height:'auto', '& .MuiChip-label':{whiteSpace:'normal',py:.5}, '& .MuiChip-icon':{ml:1} }} />; }
export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) { return <Paper variant="outlined" component="section" sx={{ p:2, minWidth:0, overflowWrap:'anywhere' }}><Stack gap={1.5}><Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}><Typography component="h2" variant="subtitle1">{title}</Typography>{action}</Stack>{children}</Stack></Paper>; }
export function Text({ children }: { children: ReactNode }) { return <Typography variant="body2" color="text.secondary">{children}</Typography>; }
