import type { ComponentProps } from 'react';
import type { StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { AdminAppHeader } from './index';
import { HeaderExample } from './examples/examples';
import { exampleControls } from './examples/story-documentation';

export default {
  title: 'Navigation/App Header',
  component: AdminAppHeader,
  tags: ['autodocs'],
  ...exampleControls('Toolbar with slots for search, account, menu and mode-specific actions.', {
    cloud: 'Облачное', server: 'Серверное', lab: 'Серверное (LAB)',
  }, { position: { control: 'select', options: ['static', 'sticky', 'fixed'] }, showActions: { control: 'boolean' } }),
  render: (args: ComponentProps<typeof HeaderExample>) => <HeaderExample key={args.variant } {...args} />,
};
type Story = StoryObj<ComponentProps<typeof HeaderExample>>;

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
