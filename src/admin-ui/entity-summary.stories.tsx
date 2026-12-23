import { Avatar, Button, Link } from '@mui/material';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { EntitySummary } from './index';

const openProfile = fn();
const meta = {
  title: 'Data Display/Entity Summary',
  component: EntitySummary,
  tags: ['autodocs'],
  argTypes: {
    title: { control: 'text' }, subtitle: { control: 'text' }, avatar: { control: false },
    status: { control: false }, metadata: { control: false }, related: { control: false }, actions: { control: false },
  },
} satisfies Meta<typeof EntitySummary>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Cloud: Story = {
  name: 'Облачное · сотрудник',
  args: {
    title: 'Алексей Пример', subtitle: 'alexey@example.test',
    avatar: <Avatar aria-hidden sx={{ bgcolor: 'action.selected', color: 'text.primary' }}>АП</Avatar>,
    status: { label: 'Активен', color: 'success' },
    metadata: [{ id: 'department', label: 'Подразделение', value: 'Демонстрационный отдел' }],
    related: [{ id: 'groups', label: 'Группы', value: <Link href="#groups">Демонстрационная группа</Link> }],
    actions: <Button onClick={openProfile}>Открыть профиль</Button>,
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Открыть профиль' }));
    await expect(openProfile).toHaveBeenCalled();
  },
};
export const StandardServer: Story = {
  name: 'Серверное · аккаунт', globals: { theme: 'light' },
  args: { title: 'Демо-аккаунт', subtitle: 'account@example.test', metadata: [
    { id: 'registered', label: 'Дата регистрации', value: '12 ноября 2026 г.' },
  ] },
};
export const Lab: Story = {
  name: 'LAB · шаблон', globals: { viewport: { value: 'phone', isRotated: false } },
  args: {
    title: 'Шаблон протокола', subtitle: 'Документы', status: { label: 'Опубликован' },
    metadata: [{ id: 'version', label: 'Версия', value: '2' }],
    related: [{ id: 'owner', label: 'Владелец', value: 'Демо-аккаунт' }],
  },
};
