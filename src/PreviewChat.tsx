import { useState } from 'react';
import { Avatar, Box, Divider, IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material';
import { ChatBubbleOutlineRounded, VideocamOutlined, MailOutlineRounded, CalendarMonthOutlined, FolderOutlined, SettingsOutlined, TagRounded, ExpandMoreRounded, SearchRounded, MoreHorizRounded, AddRounded, SendRounded } from '@mui/icons-material';
const sections = [{ name: 'Чаты', icon: ChatBubbleOutlineRounded, items: ['общий', 'команда-продукта', 'дизайн', 'разработка', 'объявления'] }, { name: 'Встречи', icon: VideocamOutlined, items: ['Предстоящие', 'Мои встречи', 'Записи'] }, { name: 'Почта', icon: MailOutlineRounded, items: ['Входящие', 'Отправленные', 'Черновики'] }, { name: 'Календарь', icon: CalendarMonthOutlined, items: ['Мой календарь', 'Календарь команды'] }, { name: 'Диск', icon: FolderOutlined, items: ['Мои файлы', 'Общие файлы', 'Недавние'] }];
export const previewProductNames = sections.map(item => item.name);

export function PreviewChat({ section, onSection, allowedProducts }: { section: string; onSection: (v: string) => void; allowedProducts?: readonly string[] }) {
  const [channel, setChannel] = useState('общий');
  const products = allowedProducts ? sections.filter(item => allowedProducts.includes(item.name)) : sections;
  const current = products.find(s => s.name === section) ?? products[0];
  if (!current) return <Paper variant="outlined" sx={{ p: 3 }}>В макете нет продуктов с подтверждённым доступом.</Paper>;
  const chat = current.name === 'Чаты';
  const roleExample = allowedProducts === undefined;
  return <Paper variant="outlined" sx={{ display: 'flex', overflow: 'auto', height: { xs: 560, md: 'calc(100dvh - 160px)' }, minHeight: 480 }}>
    <Stack component="nav" aria-label="Продукты в макете" alignItems="center" spacing={1} sx={{ width: 60, flexShrink: 0, py: 2, bgcolor: 'action.selected', borderRight: 1, borderColor: 'divider' }}>
      <Avatar sx={{ width: 30, height: 30, fontSize: 13, bgcolor: 'primary.main', mb: 2 }}>Л</Avatar>
      {products.map(({ name, icon: Icon }) => <Tooltip key={name} title={name} placement="right"><IconButton aria-label={name} aria-pressed={current.name === name} onClick={() => { onSection(name); setChannel('общий'); }} sx={{ borderRadius: 1.5, color: current.name === name ? 'primary.main' : 'text.secondary', bgcolor: current.name === name ? 'background.paper' : 'transparent' }}><Icon sx={{ fontSize: 22 }} /></IconButton></Tooltip>)}
      <Box sx={{ flex: 1 }} /><Tooltip title="Настройки"><Box><IconButton disabled aria-label="Настройки макета"><SettingsOutlined sx={{ fontSize: 21 }} /></IconButton></Box></Tooltip>{roleExample && <Avatar sx={{ width: 28, height: 28, fontSize: 11 }}>АК</Avatar>}
    </Stack>
    <Box component="nav" aria-label="Разделы продукта" sx={{ width: { xs: 165, lg: 210 }, flexShrink: 0, bgcolor: 'background.default', borderRight: 1, borderColor: 'divider', py: 2 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 2, mb: 3 }}><Typography variant="subtitle1">{current.name}</Typography><ExpandMoreRounded fontSize="small" color="action" /></Stack>
      <Stack direction="row" gap={1} alignItems="center" sx={{ px: 2, mb: 3, color: 'text.secondary' }}><SearchRounded sx={{ fontSize: 17 }} /><Typography variant="body2">Поиск</Typography></Stack>
      <Typography variant="caption" color="text.secondary" sx={{ px: 2 }}>{chat ? 'КАНАЛЫ' : 'РАЗДЕЛЫ'}</Typography>
      {current.items.map(item => <Box key={item} component="button" onClick={() => setChannel(item)} sx={{ display: 'flex', alignItems: 'center', gap: 1, width: 'calc(100% - 16px)', mx: 1, mt: .5, p: 1, border: 0, borderRadius: 1, textAlign: 'left', font: 'inherit', cursor: 'pointer', bgcolor: item === channel ? 'action.selected' : 'transparent', color: item === channel ? 'primary.main' : 'text.secondary' }}>{chat && <TagRounded sx={{ fontSize: 17 }} />}<Typography variant="body2">{item}</Typography></Box>)}
      {chat && roleExample && <><Divider sx={{ my: 2, mx: 2 }} /><Typography variant="caption" color="text.secondary" sx={{ px: 2 }}>ЛИЧНЫЕ СООБЩЕНИЯ</Typography>{['Анна Кузнецова', 'Михаил Орлов'].map(n => <Stack key={n} direction="row" alignItems="center" gap={1} sx={{ px: 2, mt: 1.5 }}><Avatar sx={{ width: 22, height: 22, fontSize: 10 }}>{n[0]}</Avatar><Typography variant="body2">{n}</Typography></Stack>)}</>}
    </Box>
    <Box sx={{ flex: 1, minWidth: 240, display: 'flex', flexDirection: 'column' }}>
      <Stack direction="row" gap={1} alignItems="center" sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>{chat && <TagRounded fontSize="small" />}<Typography variant="subtitle1" sx={{ flex: 1 }}>{chat ? channel : current.name}</Typography><MoreHorizRounded color="action" /></Stack>
      {chat && roleExample ? <><Box sx={{ flex: 1, p: { xs: 2, lg: 3 }, overflowY: 'auto' }}><Typography variant="caption" color="text.secondary" component="div" textAlign="center" sx={{ mb: 4 }}>Сегодня</Typography>
        {[{ name: 'Анна Кузнецова', initials: 'АК', time: '10:24', text: 'Коллеги, привет! Собрала материалы к нашей встрече.' }, { name: 'Михаил Орлов', initials: 'МО', time: '10:26', text: 'Спасибо! Посмотрю перед созвоном.' }, { name: 'Анна Кузнецова', initials: 'АК', time: '10:28', text: 'Отлично, обсудим всё здесь после встречи.' }].map((m, i) => <Stack key={i} direction="row" gap={1.5} sx={{ mb: 3 }}><Avatar sx={{ width: 32, height: 32, fontSize: 12, bgcolor: i === 1 ? 'action.selected' : 'primary.main', color: i === 1 ? 'primary.main' : 'primary.contrastText' }}>{m.initials}</Avatar><Box><Typography variant="body2" sx={{ fontWeight: 600 }}>{m.name}<Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>{m.time}</Typography></Typography><Typography variant="body2" sx={{ mt: .5, lineHeight: 1.7 }}>{m.text}</Typography></Box></Stack>)}
      </Box><Box sx={{ m: 2, p: 1.5, border: 1, borderColor: 'divider', borderRadius: 1.5, color: 'text.disabled' }}><Typography variant="body2" sx={{ mb: 2 }}>Сообщение в #{channel}</Typography><Stack direction="row" justifyContent="space-between"><AddRounded fontSize="small" /><SendRounded fontSize="small" /></Stack></Box></> : <Box sx={{ flex: 1, display: 'grid', placeItems: 'center', p: 3 }}><Typography color="text.secondary" variant="body2">Статичный макет раздела «{current.name}»</Typography></Box>}
    </Box>
  </Paper>;
}
