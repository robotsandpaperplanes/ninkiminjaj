import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, LinearProgress,
  Stack, Step, StepLabel, Stepper, Typography, useMediaQuery, useTheme } from '@mui/material';
import { ArrowBackOutlined, CloseOutlined } from '@mui/icons-material';

export type WorkflowStep = { id: string; label: string };
export type WorkflowAction = { label: string; onClick: () => void; disabled?: boolean };
export type WorkflowStatus =
  | { kind: 'busy'; title: string; description?: string; progress?: number }
  | { kind: 'result'; outcome: 'success' | 'partial' | 'error' | 'unknown'; title: string; description?: string };

export type AdminWorkflowDialogProps = {
  open: boolean;
  title: string;
  caption?: string;
  steps: readonly WorkflowStep[];
  activeStep: string;
  children: ReactNode;
  status?: WorkflowStatus;
  error?: string;
  primaryAction?: WorkflowAction;
  secondaryAction?: WorkflowAction;
  backAction?: WorkflowAction;
  dismissAction?: WorkflowAction;
};

const resultSeverity = { success: 'success', partial: 'warning', error: 'error', unknown: 'warning' } as const;

export function AdminWorkflowDialog({ open, title, caption, steps, activeStep, children, status, error,
  primaryAction, secondaryAction, backAction, dismissAction }: AdminWorkflowDialogProps) {
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const current = steps.findIndex(step => step.id === activeStep);
  const busy = status?.kind === 'busy';
  const canDismiss = !!dismissAction && !dismissAction.disabled;

  useEffect(() => {
    if (!open || current < 0) return;
    if (content.current) content.current.scrollTop = 0;
    heading.current?.focus({ preventScroll: true });
  }, [open, activeStep, current]);

  if (current < 0) return null;

  return <Dialog open={open} onClose={canDismiss ? dismissAction.onClick : undefined}
    disableEscapeKeyDown={!canDismiss} fullScreen={phone} maxWidth={false} aria-labelledby={`${id}-title`}
    aria-describedby={caption ? `${id}-caption` : undefined}
    slotProps={{ paper: { sx: { width: { sm: 800 }, height: { sm: 'min(720px, calc(100dvh - 64px))' }, maxWidth: { sm: 'calc(100% - 48px)' },
      maxHeight: { sm: 'calc(100dvh - 48px)' } } } }}>
    <Box sx={{ flexShrink: 0, px: { xs: 2, sm: 3 }, pt: 2.5, pb: 2 }}>
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" gap={1}>
        <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          <DialogTitle id={`${id}-title`} sx={{ p: 0 }}>{title}</DialogTitle>
          {caption && <Typography id={`${id}-caption`} variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{caption}</Typography>}
        </Box>
        {dismissAction && <IconButton aria-label="Закрыть" onClick={dismissAction.onClick} disabled={!canDismiss} sx={{ flexShrink: 0 }}>
          <CloseOutlined />
        </IconButton>}
      </Stack>
      <Stepper component="ol" aria-label="Этапы операции" activeStep={current} alternativeLabel
        sx={{ display: { xs: 'none', sm: 'flex' }, mt: 2, mb: 0, p: 0, listStyle: 'none',
          '& .MuiStep-root': { minWidth: 0, px: 0.5 }, '& .MuiStepLabel-label': { overflowWrap: 'anywhere' } }}>
        {steps.map((step, index) => <Step component="li" key={step.id} aria-current={index === current ? 'step' : undefined}>
          <StepLabel>{step.label}</StepLabel>
        </Step>)}
      </Stepper>
      <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'block', sm: 'none' }, mt: 1 }}>
        Этап {current + 1} из {steps.length}
      </Typography>
    </Box>
    <DialogContent ref={content} dividers role="region" aria-labelledby={`${id}-step`} sx={{ px: { xs: 2, sm: 3 }, py: 2.5, minHeight: 0 }}>
      <Stack gap={2} sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
        <Typography id={`${id}-step`} ref={heading} tabIndex={-1} component="h3" variant="h6">
          {steps[current].label}
        </Typography>
        {status?.kind === 'busy' && <Stack gap={1}>
          <Typography role="status">{status.title}</Typography>
          <LinearProgress aria-label={status.title} variant={status.progress === undefined ? 'indeterminate' : 'determinate'}
            value={status.progress} />
          {status.description && <Typography variant="body2" color="text.secondary">{status.description}</Typography>}
        </Stack>}
        {status?.kind === 'result' && <Alert severity={resultSeverity[status.outcome]} role="status">
          <Typography component="p" variant="subtitle1">{status.title}</Typography>
          {status.description}
        </Alert>}
        {error && <Alert severity="error">{error}</Alert>}
        <Box aria-busy={busy || undefined}>{children}</Box>
      </Stack>
    </DialogContent>
    {(dismissAction || backAction || secondaryAction || primaryAction) && <DialogActions disableSpacing sx={{ px: { xs: 2, sm: 3 }, py: 2,
      justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, flexShrink: 0 }}>
      <Stack direction="row" useFlexGap flexWrap="wrap" gap={1}>
        {dismissAction && <Button color="inherit" disabled={!canDismiss} onClick={dismissAction.onClick}>{dismissAction.label}</Button>}
        {backAction && <Button startIcon={<ArrowBackOutlined />} disabled={busy || backAction.disabled} onClick={backAction.onClick}>{backAction.label}</Button>}
      </Stack>
      <Stack direction="row" useFlexGap flexWrap="wrap" gap={1} sx={{ ml: 'auto', justifyContent: 'flex-end' }}>
        {secondaryAction && <Button disabled={busy || secondaryAction.disabled} onClick={secondaryAction.onClick}>{secondaryAction.label}</Button>}
        {primaryAction && <Button variant="contained" disabled={busy || primaryAction.disabled} onClick={primaryAction.onClick}>{primaryAction.label}</Button>}
      </Stack>
    </DialogActions>}
  </Dialog>;
}
