import type { StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { AdminPageLayout } from './index';
import { ExampleViewport, LayoutExample } from './examples/examples';
import { storyDocumentation } from './examples/story-documentation';

export default {
  title: 'Страницы/AdminPageLayout',
  component: AdminPageLayout,
  tags: ['autodocs'],
  parameters: storyDocumentation('AdminPageLayout'),
  render: ({ variant }: { variant: string }) => <ExampleViewport narrow={variant === 'narrow'}><LayoutExample variant={variant} /></ExampleViewport>,
};
type Story = StoryObj<{ variant: string }>;

export const CloudParent: Story = { name: 'Облачное · список', args: { variant: 'parent' } };
export const CloudChild: Story = {
  name: 'Облачное · профиль', args: { variant: 'child' },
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
