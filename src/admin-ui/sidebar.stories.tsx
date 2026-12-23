import type { ComponentProps } from 'react';
import type { StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { AdminSidebar } from './index';
import { SidebarExample } from './examples/examples';
import { exampleControls } from './examples/story-documentation';

export default {
  title: 'Navigation/Sidebar',
  component: AdminSidebar,
  tags: ['autodocs'],
  ...exampleControls("Renders a controlled navigation tree with the application’s section headings, widths, and row styles. Cloud, On-Prem, and LAB supply different route trees. The host owns active and expanded state and handles routing. Give the rail a bounded height to allow scrolling.", {
    cloud: 'Облачное', server: 'Серверное', lab: 'Серверное (LAB)', long: 'Длинное меню LAB',
  }, { heading: { control: 'text' }, label: { control: 'text' },
    width: { control: 'select', options: ['standard', 'cloud', 'lab'] }, initiallyExpanded: { control: 'boolean' } }, `import { AdminSidebar } from './admin-ui';

<AdminSidebar label="Навигация" groups={groups} activeId={activeId}
  expandedIds={expandedIds} onToggle={handleToggle} />`),
  render: (args: ComponentProps<typeof SidebarExample>) => <SidebarExample key={args.variant + String(args.initiallyExpanded)} {...args} />,
};
type Story = StoryObj<ComponentProps<typeof SidebarExample>>;

export const Playground: Story = { args: { variant: 'cloud', initiallyExpanded: false } };
export const CloudPreset: Story = { name: 'Cloud', args: { variant: 'cloud' } };

export const Cloud: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Облачное', args: { variant: 'cloud' },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('link', { name: 'Сотрудники' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(canvas.getByRole('button', { name: 'Встречи и мероприятия' }));
    await userEvent.click(canvas.getByRole('link', { name: 'Управление функциональностью' }));
    await expect(canvas.getByRole('link', { name: 'Управление функциональностью' })).toHaveAttribute('aria-current', 'page');
  },
};
export const StandardServer: Story = { name: 'On-Prem', args: { variant: 'server' } };
export const Lab: Story = { name: 'On-Prem LAB', args: { variant: 'lab' } };
export const Long: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Прокрутка меню LAB', args: { variant: 'long' },
  play: async ({ canvas }) => {
    const nav = canvas.getByRole('navigation');
    await expect(nav.scrollHeight).toBeGreaterThan(nav.clientHeight);
  },
};

export const Expanded: Story = {
  tags: ['regression', '!autodocs'], name: 'Раздел раскрыт', args: { variant: 'lab', initiallyExpanded: true } };
