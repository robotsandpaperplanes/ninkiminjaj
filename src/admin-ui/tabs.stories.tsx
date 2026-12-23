import type { ComponentProps } from 'react';
import type { StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { AdminTabs } from './index';
import { TabsExample } from './examples/examples';
import { exampleControls } from './examples/story-documentation';

export default {
  title: 'Layout/Tabs',
  component: AdminTabs,
  tags: ['autodocs'],
  ...exampleControls('Controlled panels with scrollable MUI tabs and keyboard navigation.', {
    standard: 'Обычные вкладки', disabled: 'Недоступная вкладка', long: 'Длинный список',
  }, { label: { control: 'text' }, keepMounted: { control: 'boolean' } }),
  render: (args: ComponentProps<typeof TabsExample>) => <TabsExample key={args.variant } {...args} />,
};
type Story = StoryObj<ComponentProps<typeof TabsExample>>;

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
