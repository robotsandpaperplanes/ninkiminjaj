import AdminPageLayout from '../shared/AdminPageLayout';
import { useState } from 'react';
import { Box, Tab } from '@mui/material';
import { collaborationCloudLabels } from '../app/routes';
import { EmptyState } from '../shared/admin-ui';

const moderationTabs = [
  { id: 'channels', label: 'Каналы', empty: 'Каналов пока нет' },
  { id: 'group-chats', label: 'Групповые чаты', empty: 'Групповых чатов пока нет' },
  { id: 'direct-messages', label: 'Личные сообщения', empty: 'Личных сообщений пока нет' },
] as const;
type ModerationTab = typeof moderationTabs[number]['id'];

export default function ChatsModerationPage() {
  const title = collaborationCloudLabels['chats-moderation'];
  const [selected, setSelected] = useState<ModerationTab>('channels');

  return <AdminPageLayout title={title}
    tabs={{
      value: selected, onChange: (_, tab: ModerationTab) => setSelected(tab), 'aria-label': title,
      children: moderationTabs.map(({ id, label }) => <Tab key={id} value={id} label={label}
        id={`moderation-tab-${id}`} aria-controls={`moderation-panel-${id}`} />),
    }}>
    {moderationTabs.map(({ id, empty }) => <Box component="section" key={id} role="tabpanel"
      id={`moderation-panel-${id}`} aria-labelledby={`moderation-tab-${id}`} hidden={id !== selected}
      tabIndex={id === selected ? 0 : undefined}>
      <EmptyState title={empty} />
    </Box>)}
  </AdminPageLayout>;
}
