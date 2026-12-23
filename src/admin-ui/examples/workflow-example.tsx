import { useEffect, useState } from 'react';
import { Alert, Button, Checkbox, Chip, FormControlLabel, Paper, Stack, TextField, Typography } from '@mui/material';
import { ChangesTable } from '../../shared/ChangesTable';
import { AdminWorkflowDialog, type WorkflowAction, type WorkflowStatus } from '../index';

type Phase = 'edit' | 'validate' | 'review' | 'confirm' | 'apply' | 'result';

const labels: Record<Phase, string> = {
  edit: 'Настройка', validate: 'Проверка', review: 'Сравнение', confirm: 'Подтверждение', apply: 'Выполнение', result: 'Результат',
};

const serverPhases: readonly Phase[] = ['edit', 'validate', 'review', 'confirm', 'apply', 'result'];
const cloudPhases: readonly Phase[] = ['edit', 'review', 'apply', 'result'];

export function WorkflowExample({ variant, title: titleOverride, caption = 'Демонстрационные данные', initiallyOpen = false }: {
  variant: string; title?: string; caption?: string; initiallyOpen?: boolean;
}) {
  const cloud = variant === 'cloud';
  const certificate = variant === 'certificate';
  const [open, setOpen] = useState(initiallyOpen);
  const [phase, setPhase] = useState<Phase>('edit');
  const [ruleName, setRuleName] = useState('');
  const [file, setFile] = useState<'example' | 'invalid'>();
  const [checking, setChecking] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [attempt, setAttempt] = useState(1);
  const title = titleOverride ?? (cloud ? 'Новое правило синхронизации' : certificate ? 'Замена сертификата' : 'Замена лицензии');
  const phases = cloud ? cloudPhases : serverPhases;
  const invalid = phase === 'validate' && !checking && file === 'invalid';
  const partial = certificate && attempt === 1;
  const changes = cloud
    ? [{ label: 'Правило', before: '—', after: ruleName.trim() }, { label: 'Группа', before: '3 сотрудника', after: '5 сотрудников' }]
    : certificate
      ? [{ label: 'Срок действия', before: 'До 30.10.2026', after: 'До 12.10.2027' }]
      : [{ label: 'Лимит пользователей', before: '100', after: '150' }];

  useEffect(() => {
    if (!checking) return;
    const timer = window.setTimeout(() => setChecking(false), 500);
    return () => window.clearTimeout(timer);
  }, [checking]);

  useEffect(() => {
    if (phase !== 'apply') return;
    const timer = window.setTimeout(() => setPhase('result'), 1800);
    return () => window.clearTimeout(timer);
  }, [phase]);

  function begin() {
    if (cloud) setPhase('review');
    else {
      setChecking(true);
      setPhase('validate');
    }
  }

  function goBack() {
    setPhase(phases[phases.indexOf(phase) - 1]);
    setAcknowledged(false);
  }

  function finish() {
    setOpen(false);
    setPhase('edit');
    setFile(undefined);
    setRuleName('');
    setAcknowledged(false);
    setAttempt(1);
  }

  const apply: WorkflowAction = { label: 'Применить', onClick: () => setPhase('apply') };
  const primaryActions: Partial<Record<Phase, WorkflowAction>> = {
    edit: { label: cloud ? 'Проверить и подтвердить' : certificate ? 'Проверить комплект' : 'Проверить лицензию', onClick: begin, disabled: cloud ? !ruleName.trim() : !file },
    validate: { label: 'Сравнить изменения', onClick: () => setPhase('review'), disabled: invalid },
    review: cloud ? apply : { label: 'К подтверждению', onClick: () => setPhase('confirm') },
    confirm: { ...apply, disabled: !acknowledged },
    result: partial ? { label: 'Повторить для узла с ошибкой', onClick: () => { setAttempt(value => value + 1); setPhase('apply'); } } : undefined,
  };
  const status: WorkflowStatus | undefined = checking ? {
    kind: 'busy', title: 'Выполняется проверка',
  } : phase === 'apply' ? {
    kind: 'busy', title: 'Применяем изменения',
    description: 'Окно можно закрыть. Демонстрационная операция продолжится.',
    progress: certificate ? 50 : undefined,
  } : phase === 'result' ? {
    kind: 'result', outcome: partial ? 'partial' : 'success',
    title: partial ? 'Изменения применены частично' : 'Изменения применены',
    description: partial ? 'Один узел подтвердил изменения. Другой узел недоступен.' : 'Демонстрационная операция завершена.',
  } : undefined;

  return <>
    <Button variant="outlined" onClick={() => setOpen(true)}>
      {phase === 'apply' ? 'Посмотреть ход выполнения' : phase === 'result' ? 'Посмотреть результат' : 'Открыть мастер'}
    </Button>
    <AdminWorkflowDialog open={open} title={title} caption={caption}
      steps={phases.map(id => ({ id, label: id === 'edit' && !cloud ? certificate ? 'Файлы' : 'Файл'
        : id === 'review' && cloud ? 'Проверка изменений' : labels[id] }))}
      activeStep={phase} status={status}
      error={invalid ? 'Не удалось прочитать демонстрационный файл. Выберите другой файл.' : undefined}
      primaryAction={primaryActions[phase]}
      backAction={phase === 'validate' || phase === 'review' || phase === 'confirm' ? { label: 'Назад', onClick: goBack } : undefined}
      dismissAction={checking ? undefined : { label: phase === 'result' ? 'Готово' : 'Закрыть окно', onClick: phase === 'result' ? finish : () => setOpen(false) }}>
      {phase === 'edit' && (cloud
        ? <TextField fullWidth label="Название правила" value={ruleName} onChange={event => setRuleName(event.target.value)} />
        : <Stack spacing={1.5} alignItems="flex-start">
          <Typography>{certificate ? 'Выберите демонстрационный комплект для замены сертификата.' : 'Выберите демонстрационный файл для замены лицензии.'}</Typography>
          <Button variant="outlined" onClick={() => setFile(variant === 'invalid' ? 'invalid' : 'example')}>
            {certificate ? 'Использовать демо-комплект' : 'Использовать демо-файл'}
          </Button>
          {variant === 'invalid' && <Button onClick={() => setFile('example')}>Выбрать другой демо-файл</Button>}
          {file && <Chip role="status" label={certificate ? 'Демо-комплект выбран' : file === 'invalid' ? 'license-invalid.lic' : 'license-demo.lic'} />}
        </Stack>)}
      {phase === 'validate' && !checking && !invalid && <Alert severity="success">Проверки пройдены.</Alert>}
      {(phase === 'review' || phase === 'confirm') && <Stack gap={2}>
        <ChangesTable rows={changes} />
        {phase === 'confirm' && <FormControlLabel label="Проверил изменения и подтверждаю применение"
          control={<Checkbox checked={acknowledged} onChange={event => setAcknowledged(event.target.checked)} />} />}
      </Stack>}
      {phase === 'result' && certificate && <Stack gap={1} aria-label="Результаты по узлам" role="group">
        <NodeResult name="Узел 01" />
        <NodeResult name="Узел 02" failed={partial} />
      </Stack>}
    </AdminWorkflowDialog>
  </>;
}

function NodeResult({ name, failed }: { name: string; failed?: boolean }) {
  return <Paper variant="outlined" sx={{ p: 1.5 }}>
    <Stack direction="row" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap={1}>
      <Typography>{name}</Typography>
      <Chip color={failed ? 'error' : 'success'} label={failed ? 'Не применено' : 'Применено'} />
    </Stack>
  </Paper>;
}
