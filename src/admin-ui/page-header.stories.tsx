import { Button } from '@mui/material';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { AdminPageHeader } from './index';

const onSettings = fn();
const meta = {
  title: 'Layout/Page Header',
  component: AdminPageHeader,
  tags: ['autodocs'],
  argTypes: {
    title: { control: 'text' }, caption: { control: 'text' },
    actions: { control: false }, breadcrumb: { control: false }, titleRef: { control: false },
  },
} satisfies Meta<typeof AdminPageHeader>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Parent: Story = { name: 'Заголовок списка', args: { title: 'Сотрудники' } };
export const Child: Story = {
  name: 'Заголовок профиля',
  args: {
    title: 'Профиль сотрудника', caption: 'Алексей Пример · alexey@example.test',
    breadcrumb: { label: 'Сотрудники', href: '#employees', onNavigate: fn() },
    actions: <Button variant="contained" onClick={onSettings}>Открыть настройки</Button>,
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Открыть настройки' }));
    await expect(onSettings).toHaveBeenCalledTimes(1);
  },
};

export const Lab: Story = {
  name: 'LAB · длинный заголовок',
  args: { ...Child.args, title: 'Параметры сетевого подключения демонстрационной организации' },
  globals: { viewport: { value: 'phone', isRotated: false } },
};
