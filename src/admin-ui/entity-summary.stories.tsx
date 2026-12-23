import { Avatar, Button, Link } from '@mui/material';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { EntitySummary, type EntitySummaryProps } from './index';
import { playgroundControls } from './examples/story-documentation';

type Args = EntitySummaryProps & { statusLabel?: string; showMetadata?: boolean; showRelated?: boolean; showActions?: boolean };
const openProfile = fn();
const meta = {
  title: 'Data Display/Entity Summary',
  component: EntitySummary,
  tags: ['autodocs'],
  ...playgroundControls(
    'Summarizes an employee, account, or managed entity with status, metadata, and optional actions. Related links retain their normal keyboard behavior. On narrow screens the identity and actions wrap. The host supplies authorized actions and related records.',
    `import { EntitySummary } from './admin-ui';

<EntitySummary title={employee.name} subtitle={employee.email}
  status={status} metadata={fields} related={related} actions={actions} />`,
    { title: { control: 'text' }, subtitle: { control: 'text' }, statusLabel: { control: 'text' },
      showMetadata: { control: 'boolean' }, showRelated: { control: 'boolean' }, showActions: { control: 'boolean' } },
  ),
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

const employeeSummary = {
    title: 'Алексей Пример', subtitle: 'alexey@example.test',
    avatar: <Avatar aria-hidden sx={{ bgcolor: 'action.selected', color: 'text.primary' }}>АП</Avatar>,
    status: { label: 'Активен', color: 'success' },
    metadata: [{ id: 'department', label: 'Подразделение', value: 'Демонстрационный отдел' }],
    related: [{ id: 'groups', label: 'Группы', value: <Link href="#groups">Демонстрационная группа</Link> }],
    actions: <Button onClick={openProfile}>Открыть профиль</Button>,
  } satisfies EntitySummaryProps;

export const Playground: Story = {
  args: { ...employeeSummary, statusLabel: 'Активен', showMetadata: true, showRelated: true, showActions: true },
  render: ({ statusLabel, showMetadata, showRelated, showActions, status, metadata, related, actions, ...args }) =>
    <EntitySummary {...args} status={statusLabel ? { ...status, label: statusLabel } : undefined}
      metadata={showMetadata ? metadata : undefined} related={showRelated ? related : undefined} actions={showActions ? actions : undefined} />,
};
export const CloudPreset: Story = { name: 'Cloud', args: employeeSummary };

export const Cloud: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Облачное · сотрудник',
  args: employeeSummary,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Открыть профиль' }));
    await expect(openProfile).toHaveBeenCalled();
  },
};
export const StandardServer: Story = {
  name: 'On-Prem',
  args: { title: 'Демо-аккаунт', subtitle: 'account@example.test', metadata: [
    { id: 'registered', label: 'Дата регистрации', value: '12 ноября 2026 г.' },
  ] },
};
export const Lab: Story = {
  name: 'On-Prem LAB',
  args: {
    title: 'Шаблон протокола', subtitle: 'Документы', status: { label: 'Опубликован' },
    metadata: [{ id: 'version', label: 'Версия', value: '2' }],
    related: [{ id: 'owner', label: 'Владелец', value: 'Демо-аккаунт' }],
  },
};
