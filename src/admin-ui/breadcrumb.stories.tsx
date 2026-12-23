import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { AdminBreadcrumb, type AdminBreadcrumbProps } from './index';
import { playgroundControls } from './examples/story-documentation';

type Args = AdminBreadcrumbProps & { firstLabel?: string; secondLabel?: string; withTrail?: boolean };
const back = fn();
const second = fn();
const meta = {
  title: 'Navigation/Breadcrumb',
  component: AdminBreadcrumb,
  tags: ['autodocs'],
  ...playgroundControls(
    'Shows ancestors as links. Use a single link for a parent route or supply a trail for deeper pages. Tab and Enter work like ordinary links. The host can intercept navigation for a router, while the trail can scroll horizontally when it runs out of space.',
    `import { AdminBreadcrumb } from './admin-ui';

<AdminBreadcrumb links={[{ label: 'Сотрудники', href: '/cloud/employees' }]} />`,
    { label: { control: 'text' }, firstLabel: { control: 'text' }, secondLabel: { control: 'text' },
      withTrail: { control: 'boolean' } },
  ),
  args: { label: 'Навигация по разделам' },
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {
  args: { links: [], firstLabel: 'Организация', secondLabel: 'Сотрудники', withTrail: true },
  render: ({ label, firstLabel = 'Организация', secondLabel = 'Сотрудники', withTrail }) =>
    <AdminBreadcrumb label={label} links={withTrail
      ? [{ label: firstLabel, href: '#organization', onNavigate: back }, { label: secondLabel, href: '#employees', onNavigate: second }]
      : [{ label: firstLabel, href: '#organization', onNavigate: back }]} />,
};

export const BackLink: Story = {
  tags: ['regression', '!autodocs'],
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
  tags: ['regression', '!autodocs'],
  name: 'Путь к разделу',
  args: { links: [
    { label: 'Организация', href: '#organization', onNavigate: fn() },
    { label: 'Сотрудники', href: '#employees', onNavigate: fn() },
  ] },
};
