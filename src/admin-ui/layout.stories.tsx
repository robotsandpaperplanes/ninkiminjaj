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
  ...exampleControls("Builds a page around a heading, optional ancestors, actions, and tabs. Cloud and LAB use the shared frame. The On-Prem fixture shows server content in that frame. Actions stack under the heading below the container breakpoint. The host owns routes and active content.", {
    parent: 'Список', child: 'Профиль', server: 'Серверное', lab: 'Серверное (LAB)', narrow: 'Длинный заголовок',
  }, { title: { control: 'text' }, caption: { control: 'text' }, withBreadcrumb: { control: 'boolean' }, withActions: { control: 'boolean' }, withTabs: { control: 'boolean' } }, `import { AdminPageLayout } from './admin-ui';

<AdminPageLayout title="Сетевые настройки" actions={actions} tabs={tabProps}>
  {content}
</AdminPageLayout>`),
  render: (args: ComponentProps<typeof LayoutExample>) => <ExampleViewport><LayoutExample key={args.variant} {...args} /></ExampleViewport>,
};
type Story = StoryObj<ComponentProps<typeof LayoutExample>>;

export const Playground: Story = { args: { variant: 'parent' } };

export const CloudParent: Story = {
  name: 'Cloud',
  args: { variant: 'parent', title: 'Сотрудники', caption: 'Управление сотрудниками организации', withBreadcrumb: false, withTabs: false, withActions: true },
};
export const CloudChild: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Облачное · профиль', args: { variant: 'child', withBreadcrumb: true, withTabs: true, withActions: true },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('navigation', { name: 'Навигация по разделам' })).toBeVisible();
    await userEvent.click(canvas.getByRole('tab', { name: 'История' }));
    await expect(canvas.getByText('История изменений')).toBeVisible();
  },
};
export const StandardServer: Story = { name: 'On-Prem', args: { variant: 'server' } };
export const Lab: Story = { name: 'On-Prem LAB', args: { variant: 'lab' } };
export const Narrow: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Длинный заголовок', args: { variant: 'narrow' }, globals: { viewport: { value: 'phone', isRotated: false } },
  render: args => <ExampleViewport narrow><LayoutExample {...args} /></ExampleViewport>,
  play: async ({ canvas }) => {
    const title = canvas.getByRole('heading', { level: 1 });
    const action = canvas.getByRole('button', { name: 'Открыть настройки' });
    await expect(action.getBoundingClientRect().top).toBeGreaterThan(title.getBoundingClientRect().top);
  },
};
