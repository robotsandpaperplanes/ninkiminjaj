import { useState } from 'react';
import { Alert, Box, Button, Card, CardActionArea, CardContent, Stack, Tab, Tabs, Typography } from '@mui/material';
import { CalendarMonthOutlined, ExtensionOutlined, ForumOutlined, SchoolOutlined, ShieldOutlined, ViewKanbanOutlined } from '@mui/icons-material';
import { TextField } from '../app/ModeVisibility';
import { FormDialog, PageHeading } from '../shared/admin-ui';

const catalog = [
  { name: 'С календарями', icon: CalendarMonthOutlined, items: [
    ['Google Calendar', 'Создавайте встречи и приглашайте коллег прямо из своего Google Календаря.'],
    ['Outlook', 'Создавайте встречи и приглашайте участников прямо из календаря Outlook.'],
    ['CommuniGate Pro', 'Создавайте встречи при планировании мероприятия из календаря.'],
    ['МойОфис', 'Создавайте встречи при планировании мероприятия из календаря.'],
  ] },
  { name: 'Коммуникации', icon: ForumOutlined, items: [['СМС-напоминания Exolve', 'Напоминания участникам о предстоящих мероприятиях.']] },
  { name: 'Расширения для браузеров', icon: ExtensionOutlined, items: [['Google Chrome', 'Создавайте встречи из Google Календаря с помощью расширения.'], ['Yandex Browser', 'Создавайте встречи из Яндекс Календаря с помощью расширения.']] },
  { name: 'LMS', icon: SchoolOutlined, items: ['Teachbase', 'iSpring', 'GetCourse', 'Moodle (Открытые технологии)'].map(name => [name, 'Создавайте онлайн-встречи и вебинары внутри учебных программ.']) },
  { name: 'CRM', icon: ViewKanbanOutlined, items: [['Bitrix 24', 'Автоматизируйте создание лидов из участников мероприятия.']] },
  { name: 'Прокторинг', icon: ShieldOutlined, items: [['ProctorEdu', 'Оценивайте поведение пользователей при прохождении онлайн-тестирования в сервисе обучения.']] },
];
export default function IntegrationsPage() {
  const [tab, setTab] = useState(0);
  const [detail, setDetail] = useState<string | null>(null);
  const [request, setRequest] = useState(false);
  const [suggestion, setSuggestion] = useState('');
  const [recorded, setRecorded] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const category = catalog[tab];
  const Icon = category.icon;
  return <><PageHeading title="Интеграции" description="Каталог интеграций с календарями, коммуникациями и системами обучения" action={<Button variant="outlined" onClick={() => { setRequest(true); setSuggestion(''); setRecorded(false); setSubmitted(false); }}>Предложить интеграцию</Button>} /><Tabs value={tab} onChange={(_, value: number) => setTab(value)} variant="scrollable" scrollButtons="auto" aria-label="Категории интеграций" sx={{ mb: 3 }}>{catalog.map((item, index) => <Tab key={item.name} label={item.name} id={`integration-tab-${index}`} aria-controls={`integration-panel-${index}`} />)}</Tabs><Box role="tabpanel" id={`integration-panel-${tab}`} aria-labelledby={`integration-tab-${tab}`}><Typography component="h2" variant="h6" sx={{ mb: 2 }}>{category.name}</Typography><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(3, minmax(0, 1fr))' }, gap: 3 }}>{category.items.map(([name, description]) => <Card key={name} variant="outlined"><CardActionArea onClick={() => setDetail(name)} sx={{ height: '100%' }}><CardContent sx={{ p: 3 }}><Stack gap={2}><Icon color="primary" /><Typography component="h3" variant="h6">{name}</Typography><Typography variant="body2" color="text.secondary">{description}</Typography><Typography color="primary" variant="body2">Подробнее</Typography></Stack></CardContent></CardActionArea></Card>)}</Box></Box><FormDialog title={detail || 'Интеграция'} open={!!detail} onClose={() => setDetail(null)}><Stack gap={2}><Typography>{catalog.flatMap(item => item.items).find(([name]) => name === detail)?.[1]}</Typography></Stack></FormDialog><FormDialog title="Предложить интеграцию" open={request} onClose={() => setRequest(false)} actions={!recorded && <Button variant="contained" onClick={() => { setSubmitted(true); if (suggestion.trim()) setRecorded(true); }}>Сохранить запрос</Button>}>{recorded ? <Alert severity="success">Предложение сохранено.</Alert> : <Stack gap={2}><TextField autoFocus label="Описание интеграции" multiline minRows={3} value={suggestion} onChange={e => setSuggestion(e.target.value)} error={submitted && !suggestion.trim()} helperText={submitted && !suggestion.trim() ? 'Опишите нужную интеграцию' : undefined} /></Stack>}</FormDialog></>;
}
