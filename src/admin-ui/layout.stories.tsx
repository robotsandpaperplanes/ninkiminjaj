import type { ComponentProps } from 'react';
import type { StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { AdminPageLayout } from './index';
import { ExampleViewport, LayoutExample } from './examples/examples';
import { exampleControls } from './examples/story-documentation';

export default {
  title: 'Layout/Admin Page Layout',
  component: AdminPageLayout,
  tags: ['autodocs'],
  ...exampleControls('The shared Cloud and LAB page structure. The Standard On-Prem example demonstrates adoption with server content.', {
    parent: 'Список', child: 'Профиль', server: 'Серверное', lab: 'Серверное (LAB)', narrow: 'Длинный заголовок',
  }, { title: { control: 'text' }, caption: { control: 'text' }, withBreadcrumb: { control: 'boolean' }, withActions: { control: 'boolean' }, withTabs: { control: 'boolean' } }),
  render: (args: ComponentProps<typeof LayoutExample>) => <ExampleViewport narrow={args.variant === 'narrow'}><LayoutExample key={args.variant } {...args} /></ExampleViewport>,
};
type Story = StoryObj<ComponentProps<typeof LayoutExample>>;

export const CloudParent: Story = {
  name: 'Облачное · список',
  args: { variant: 'parent', title: 'Сотрудники', caption: 'Управление сотрудниками организации', withBreadcrumb: false, withTabs: false, withActions: true },
};
export const CloudChild: Story = {
  name: 'Облачное · профиль', args: { variant: 'child', withBreadcrumb: true, withTabs: true, withActions: true },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('navigation', { name: 'Навигация по разделам' })).toBeVisible();
    await userEvent.click(canvas.getByRole('tab', { name: 'История' }));
    await expect(canvas.getByText('История изменений')).toBeVisible();
  },
};
export const StandardServer: Story = { name: 'Серверное · настройки', args: { variant: 'server' }, globals: { theme: 'light' } };
export const Lab: Story = { name: 'Серверное (LAB) · настройки', args: { variant: 'lab' } };
export const Narrow: Story = {
  name: 'Длинный заголовок', args: { variant: 'narrow' }, globals: { viewport: { value: 'phone', isRotated: false } },
  play: async ({ canvas }) => {
    const title = canvas.getByRole('heading', { level: 1 });
    const action = canvas.getByRole('button', { name: 'Открыть настройки' });
    await expect(action.getBoundingClientRect().top).toBeGreaterThan(title.getBoundingClientRect().top);
  },
};
