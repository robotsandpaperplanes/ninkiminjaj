import { useState } from 'react';
import { Box, Tab, Tabs } from '@mui/material';
import { collaborationCloudLabels } from '../app/routes';
import { EmptyState, PageHeading } from '../shared/admin-ui';

const moderationTabs = [
  { id: 'channels', label: 'Каналы', empty: 'Каналов пока нет' },
  { id: 'group-chats', label: 'Групповые чаты', empty: 'Групповых чатов пока нет' },
  { id: 'direct-messages', label: 'Личные сообщения', empty: 'Личных сообщений пока нет' },
] as const;
type ModerationTab = typeof moderationTabs[number]['id'];

export default function ChatsModerationPage() {
  const title = collaborationCloudLabels['chats-moderation'];
  const [selected, setSelected] = useState<ModerationTab>('channels');

  return <>
    <PageHeading title={title} />
    <Tabs value={selected} onChange={(_, tab: ModerationTab) => setSelected(tab)} aria-label={title}
      variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}>
      {moderationTabs.map(({ id, label }) => <Tab key={id} value={id} label={label}
        id={`moderation-tab-${id}`} aria-controls={`moderation-panel-${id}`} />)}
    </Tabs>
    {moderationTabs.map(({ id, empty }) => <Box component="section" key={id} role="tabpanel"
      id={`moderation-panel-${id}`} aria-labelledby={`moderation-tab-${id}`} hidden={id !== selected}
      tabIndex={id === selected ? 0 : undefined}>
      <EmptyState title={empty} />
    </Box>)}
  </>;
}
