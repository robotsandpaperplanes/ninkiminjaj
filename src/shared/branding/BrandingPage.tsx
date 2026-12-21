import AdminPageLayout from '../AdminPageLayout';
import { useState } from 'react';
import { Alert, Box, Button, Card, CardActionArea, CardContent, Chip, FormControlLabel, Paper, Stack, Switch, Typography } from '@mui/material';
import { AddOutlined, ArrowBackOutlined } from '@mui/icons-material';
import { Dialog } from '../../app/ModeVisibility';
import BrandingForm from './BrandingForm';
import { brandingErrors, brandingKey, brandingSeed, isBrandingState, newTemplate, reminderPreview, type BrandingTemplate } from './model';
import { ConfirmAction, FormDialog, PageHeading, readWorkingCopy, writeWorkingCopy } from '../admin-ui';

export default function BrandingPage({ environment, notify, storageKey = brandingKey(environment), legacyLayout = environment === 'on-prem' }: { legacyLayout?: boolean; storageKey?: string; environment: 'cloud' | 'on-prem'; notify: (message: string) => void }) {
  const [state, setState] = useState(() => readWorkingCopy(storageKey, brandingSeed, isBrandingState));
  const [draft, setDraft] = useState<BrandingTemplate | null>(null);
  const [makeDefault, setMakeDefault] = useState(false);
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [preview, setPreview] = useState(false);
  const [confirm, setConfirm] = useState<'discard' | 'reset' | null>(null);
  const original = state.templates.find(item => item.id === draft?.id);
  const dirty = draft !== null && (JSON.stringify(draft) !== JSON.stringify(original) || makeDefault !== (state.defaultId === draft.id) || !!password);
  const errors = draft ? brandingErrors(draft) : {};
  const open = (template: BrandingTemplate) => { setDraft(structuredClone(template)); setMakeDefault(state.defaultId === template.id); setSubmitted(false); setPassword(''); };
  const close = () => { setDraft(null); setPassword(''); setSubmitted(false); };
  const save = () => {
    setSubmitted(true);
    if (!draft || Object.keys(errors).length) { notify('Проверьте поля формы'); return; }
    const next = { templates: original ? state.templates.map(item => item.id === draft.id ? { ...draft, name: draft.name.trim() } : item) : [...state.templates, { ...draft, name: draft.name.trim() }], defaultId: makeDefault ? draft.id : state.defaultId };
    const persisted = writeWorkingCopy(storageKey, next);
    setState(next); close();
    notify(persisted ? 'Шаблон брендирования сохранён' : 'Шаблон сохранён в сеансе. Хранилище браузера недоступно или заполнено.');
  };
  const title = 'Брендирование';
  const caption = 'Шаблоны оформления вебинаров, рассылок и страниц мероприятий';
  const actions = !draft ? <Button variant="contained" startIcon={<AddOutlined />} onClick={() => open({ ...newTemplate(`brand-${Math.max(0, ...state.templates.map(item => Number(item.id.split('-').at(-1)) || 0)) + 1}`), created: new Date().toISOString().slice(0, 10) })}>Создать шаблон</Button> : undefined;
  const content = <>
    {!draft ? <><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' }, gap: 3 }}>{state.templates.map(template => <Card key={template.id} variant="outlined"><CardActionArea onClick={() => open(template)} aria-label={`Редактировать шаблон: ${template.name}`}><CardContent><Stack gap={2}>{state.defaultId === template.id && <Chip color="primary" size="small" label="По умолчанию" sx={{ alignSelf: 'flex-start' }} />}<Box sx={{ minHeight: 110, bgcolor: 'common.white', borderRadius: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{template.logo ? <Box component="img" src={template.logo} alt="Логотип организации" sx={{ width: 170, maxWidth: '100%', height: 70, objectFit: 'contain' }} /> : <Typography color="text.secondary">Логотип не задан</Typography>}</Box><Typography component="h2" variant="h6" sx={{ overflowWrap: 'anywhere' }}>{template.name}</Typography><Typography variant="body2" color="text.secondary">Создан: {template.created}</Typography></Stack></CardContent></CardActionArea></Card>)}</Box><Button color="inherit" sx={{ mt: 3 }} onClick={() => setConfirm('reset')}>Сбросить демоданные</Button></> : <Dialog fullScreen keepMounted open={!!draft} onClose={() => dirty ? setConfirm('discard') : close()} aria-labelledby="branding-editor-title"><Stack sx={{ height: '100dvh', overflow: 'hidden' }}><Stack direction="row" alignItems="center" gap={2} sx={{ p: 2, borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}><Button startIcon={<ArrowBackOutlined />} color="inherit" onClick={() => dirty ? setConfirm('discard') : close()}>Назад</Button><Typography id="branding-editor-title" component="h1" variant="h6" sx={{ flex: 1 }}>{original ? original.name : 'Новый шаблон'}</Typography><Button variant="contained" disabled={!dirty} onClick={save}>Сохранить</Button></Stack><Stack gap={3} sx={{ overflowY: 'auto', flex: 1, minHeight: 0, p: { xs: 2, sm: 3 }, width: '100%', maxWidth: 1120, mx: 'auto' }}>
      <FormControlLabel control={<Switch checked={makeDefault} disabled={state.defaultId === draft.id} onChange={(_, checked) => setMakeDefault(checked)} />} label="Использовать по умолчанию" />
      <BrandingForm value={draft} onChange={setDraft} errors={submitted ? errors : {}} password={password} onPasswordChange={setPassword} onPreview={() => setPreview(true)} />
      {submitted && !!Object.keys(errors).length && <Alert severity="error">Проверьте поля формы: есть незаполненные или некорректные значения.</Alert>}
      <Paper variant="outlined" sx={{ p: 2, position: 'sticky', bottom: 16, zIndex: 1 }}><Stack direction="row" gap={1} flexWrap="wrap" justifyContent="flex-end"><Button color="inherit" onClick={() => dirty ? setConfirm('discard') : close()}>Отмена</Button><Button onClick={() => setPreview(true)}>Предпросмотр</Button></Stack></Paper>
    </Stack></Stack></Dialog>}
    <FormDialog title="Предпросмотр брендирования" open={preview && !!draft} onClose={() => setPreview(false)}>{draft && <Stack gap={3}><Paper variant="outlined" sx={{ p: 3 }}>{draft.logo && <Box component="img" src={draft.logo} alt="Логотип в предпросмотре" sx={{ maxWidth: 200, maxHeight: 70, bgcolor: 'common.white', p: 1, borderRadius: 1 }} />}<Typography variant="h6" sx={{ mt: 2 }}>{draft.webinarName || draft.name}</Typography><Typography variant="body2">{draft.linkName}</Typography><Typography variant="body2">От: {draft.sender || draft.name}</Typography>{draft.signatureEnabled && <Typography variant="body2">{draft.signature}</Typography>}<Button sx={{ color: /^#[0-9a-f]{6}$/i.test(draft.color) ? draft.color : 'primary.main', mt: 2 }} onClick={() => notify('Это пример кнопки на странице мероприятия')}>Присоединиться</Button>{draft.social && <Typography variant="body2">Кнопки социальных сетей включены</Typography>}{draft.questions && <Typography variant="body2">Задать вопрос: {draft.questionEmail}</Typography>}</Paper>{draft.htmlEnabled && <Box component="iframe" title="Предпросмотр письма" sandbox="" referrerPolicy="no-referrer" srcDoc={`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">${reminderPreview(draft)}`} sx={{ width: '100%', height: 260, border: 1, borderColor: 'divider', bgcolor: 'common.white' }} />}{draft.agreements.map(item => <Typography key={item.id} variant="body2">{item.text}{item.required ? ' · Обязательное' : ''}</Typography>)}</Stack>}</FormDialog>
    <ConfirmAction title={confirm === 'reset' ? 'Сбросить демоданные брендирования?' : 'Отменить несохранённые изменения?'} open={!!confirm} label={confirm === 'reset' ? 'Сбросить' : 'Отменить изменения'} onClose={() => setConfirm(null)} onConfirm={() => { if (confirm === 'reset') { const next = brandingSeed(); const persisted = writeWorkingCopy(storageKey, next); setState(next); notify(persisted ? 'Демоданные брендирования восстановлены' : 'Демоданные восстановлены в сеансе. Хранилище браузера недоступно.'); } else close(); setConfirm(null); }}>Изменения текущего раздела будут сброшены. Данные остальных разделов и другого режима сохранятся.</ConfirmAction>
  </>;
  return legacyLayout
    ? <><PageHeading title={title} description={caption} action={actions} />{content}</>
    : <AdminPageLayout title={title} caption={caption} actions={actions}>{content}</AdminPageLayout>;
}
