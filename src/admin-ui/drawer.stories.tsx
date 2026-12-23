import type { ComponentProps } from 'react';
import type { StoryObj } from '@storybook/react-vite';
import { expect, waitFor, screen, within } from 'storybook/test';
import { EntityDetailsDrawer } from './index';
import { DrawerExample } from './examples/examples';
import { exampleControls } from './examples/story-documentation';

export default {
  title: 'Overlays/Details Drawer',
  component: EntityDetailsDrawer,
  tags: ['autodocs'],
  ...exampleControls('Controlled modal details panel. The host owns draft values, save and close handling.', {
    edit: 'Редактирование', 'read-only': 'Только просмотр', server: 'Серверное · аккаунт', lab: 'LAB · шаблон', loading: 'Загрузка', pending: 'Сохранение', error: 'Ошибка',
  }, { title: { control: 'text' }, initiallyOpen: { control: 'boolean' }, withTabs: { control: 'boolean' } }),
  render: (args: ComponentProps<typeof DrawerExample>, { viewMode }: { viewMode: string }) => <DrawerExample key={args.variant + String(args.initiallyOpen)} {...args} initiallyOpen={viewMode === 'docs' ? false : args.initiallyOpen} />,
};
type Story = StoryObj<ComponentProps<typeof DrawerExample>>;

export const Edit: Story = {
  name: 'Редактирование и сохранение', args: { variant: 'edit' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Открыть сведения' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Сведения о записи' }));
    await userEvent.clear(dialog.getByRole('textbox'));
    await expect(dialog.getByRole('button', { name: 'Сохранить' })).toBeDisabled();
    await userEvent.type(dialog.getByRole('textbox'), 'Новая запись');
    await userEvent.click(dialog.getByRole('button', { name: 'Сохранить' }));
    await expect(await canvas.findByRole('status')).toHaveTextContent('Новая запись');
  },
};
export const ReadOnly: Story = {
  name: 'Только просмотр', args: { variant: 'read-only' }, globals: { theme: 'light' },
  play: async context => {
    await open(context);
    await expect(screen.queryByRole('button', { name: 'Сохранить' })).not.toBeInTheDocument();
  },
};
export const Loading: Story = { name: 'Загрузка', args: { variant: 'loading' }, play: open };
export const Error: Story = { name: 'Ошибка сохранения', args: { variant: 'error' }, play: open };
export const Pending: Story = {
  name: 'Выполнение сохранения', args: { variant: 'pending' },
  play: async context => {
    await open(context);
    await context.userEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    await expect(screen.getByRole('progressbar', { name: 'Сохранение' })).toBeVisible();
    await expect(screen.getByRole('button', { name: 'Отмена' })).toBeDisabled();
  },
};

async function open({ canvas, userEvent }: Parameters<NonNullable<Story['play']>>[0]) {
  await userEvent.click(canvas.getByRole('button', { name: 'Открыть сведения' }));
  await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());
}

export const Closed: Story = { name: 'Закрытая панель', args: { variant: 'edit' } };
export const StandardServer: Story = {
  name: 'Серверное · аккаунт', args: { variant: 'server', initiallyOpen: true }, globals: { theme: 'light' },
};
export const Lab: Story = {
  name: 'LAB · шаблон с вкладками', args: { variant: 'lab', initiallyOpen: true, withTabs: true },
  play: async ({ userEvent }) => {
    const dialog = within(await screen.findByRole('dialog'));
    await userEvent.click(dialog.getByRole('button', { name: 'Показать историю' }));
    await expect(dialog.getByRole('tabpanel', { name: 'История' })).toHaveTextContent('История изменений');
  },
};
