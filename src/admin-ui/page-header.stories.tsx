import { Button } from '@mui/material';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { AdminPageHeader, type AdminPageHeaderProps } from './index';
import { playgroundControls } from './examples/story-documentation';

type Args = AdminPageHeaderProps & { withBreadcrumb?: boolean; withActions?: boolean };
const onSettings = fn();
const breadcrumb = { label: 'Сотрудники', href: '#employees', onNavigate: fn() };
const actions = <Button variant="contained" onClick={onSettings}>Открыть настройки</Button>;
const meta = {
  title: 'Layout/Page Header',
  component: AdminPageHeader,
  tags: ['autodocs'],
  ...playgroundControls(
    'Provides the page heading, optional caption, ancestors, and actions across modes. In narrow containers, actions flow below the heading. Use titleRef to move focus after navigation when needed. The host owns the ancestor routes and actions.',
    `import { AdminPageHeader } from './admin-ui';

<AdminPageHeader title="Профиль сотрудника" caption={caption}
  breadcrumb={ancestors} actions={actions} />`,
    { title: { control: 'text' }, caption: { control: 'text' }, withBreadcrumb: { control: 'boolean' }, withActions: { control: 'boolean' } },
  ),
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {
  args: { title: 'Профиль сотрудника', caption: 'Алексей Пример · alexey@example.test', withBreadcrumb: true, withActions: true },
  render: ({ title, caption, withBreadcrumb, withActions }) =>
    <AdminPageHeader title={title} caption={caption} breadcrumb={withBreadcrumb ? breadcrumb : undefined} actions={withActions ? actions : undefined} />,
};

export const Parent: Story = { tags: ['regression', '!autodocs'], name: 'Заголовок списка', args: { title: 'Сотрудники' } };
export const Child: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Заголовок профиля',
  args: {
    title: 'Профиль сотрудника', caption: 'Алексей Пример · alexey@example.test',
    breadcrumb, actions,
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Открыть настройки' }));
    await expect(onSettings).toHaveBeenCalledTimes(1);
  },
};

export const Lab: Story = {
  tags: ['regression', '!autodocs'],
  name: 'LAB · длинный заголовок',
  args: { ...Child.args, title: 'Параметры сетевого подключения демонстрационной организации' },
  globals: { viewport: { value: 'phone', isRotated: false } },
};
