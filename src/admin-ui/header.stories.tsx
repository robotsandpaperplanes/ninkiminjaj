import type { StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { AdminAppHeader } from './index';
import { HeaderExample } from './examples/examples';
import { storyDocumentation } from './examples/story-documentation';

export default {
  title: 'Навигация/AdminAppHeader',
  component: AdminAppHeader,
  tags: ['autodocs'],
  parameters: storyDocumentation('AdminAppHeader'),
  render: HeaderExample,
};
type Story = StoryObj<{ variant: string }>;

export const Cloud: Story = { name: 'Облачное', args: { variant: 'cloud' } };
export const StandardServer: Story = {
  name: 'Серверное', args: { variant: 'server' }, globals: { theme: 'light' },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: 'Поиск' })).not.toBeInTheDocument();
  },
};
export const Lab: Story = {
  name: 'Серверное (LAB)', args: { variant: 'lab' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Обзор системы' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Открыт обзор системы');
  },
};
