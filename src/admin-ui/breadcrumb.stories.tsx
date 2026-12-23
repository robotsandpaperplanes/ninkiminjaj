import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { AdminBreadcrumb } from './index';

const back = fn();
const meta = {
  title: 'Navigation/Breadcrumb',
  component: AdminBreadcrumb,
  tags: ['autodocs'],
  argTypes: { links: { control: false }, label: { control: 'text' } },
  args: { label: 'Навигация по разделам' },
} satisfies Meta<typeof AdminBreadcrumb>;
export default meta;
type Story = StoryObj<typeof meta>;

export const BackLink: Story = {
  name: 'Вернуться к списку',
  args: { links: [{ label: 'Сотрудники', href: '#employees', onNavigate: back }] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('link', { name: 'Сотрудники' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(back).toHaveBeenCalledTimes(1);
  },
};
export const Trail: Story = {
  name: 'Путь к разделу',
  args: { links: [
    { label: 'Организация', href: '#organization', onNavigate: fn() },
    { label: 'Сотрудники', href: '#employees', onNavigate: fn() },
  ] },
};
