import type { StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { AdminSidebar } from './index';
import { SidebarExample } from './examples/examples';
import { storyDocumentation } from './examples/story-documentation';

export default {
  title: 'Навигация/AdminSidebar',
  component: AdminSidebar,
  tags: ['autodocs'],
  parameters: storyDocumentation('AdminSidebar'),
  render: SidebarExample,
};
type Story = StoryObj<{ variant: string }>;

export const Cloud: Story = {
  name: 'Облачное', args: { variant: 'cloud' },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('link', { name: 'Сотрудники' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(canvas.getByRole('button', { name: 'Встречи и мероприятия' }));
    await userEvent.click(canvas.getByRole('link', { name: 'Управление функциональностью' }));
    await expect(canvas.getByRole('link', { name: 'Управление функциональностью' })).toHaveAttribute('aria-current', 'page');
  },
};
export const StandardServer: Story = { name: 'Серверное', args: { variant: 'server' }, globals: { theme: 'light' } };
export const Lab: Story = { name: 'Серверное (LAB)', args: { variant: 'lab' } };
export const Long: Story = {
  name: 'Прокрутка меню LAB', args: { variant: 'long' },
  play: async ({ canvas }) => {
    const nav = canvas.getByRole('navigation');
    await expect(nav.scrollHeight).toBeGreaterThan(nav.clientHeight);
  },
};
