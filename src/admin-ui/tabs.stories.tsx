import type { StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { AdminTabs } from './index';
import { TabsExample } from './examples/examples';
import { storyDocumentation } from './examples/story-documentation';

export default {
  title: 'Страницы/AdminTabs',
  component: AdminTabs,
  tags: ['autodocs'],
  parameters: storyDocumentation('AdminTabs'),
  render: TabsExample,
};
type Story = StoryObj<{ variant: string }>;

export const Keyboard: Story = {
  name: 'Управление с клавиатуры', args: { variant: 'standard' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('tab', { name: 'Основное' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    await expect(canvas.getByRole('tabpanel', { name: 'История' })).toHaveTextContent('История изменений');
  },
};
export const Disabled: Story = {
  name: 'Недоступная вкладка', args: { variant: 'disabled' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('tab', { name: 'Права доступа' })).toBeDisabled();
  },
};
export const Long: Story = { name: 'Прокрутка вкладок', args: { variant: 'long' }, globals: { viewport: { value: 'phone', isRotated: false } } };
