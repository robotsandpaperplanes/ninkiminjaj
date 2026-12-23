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
  ...exampleControls("A modal details panel with optional tabs and save actions. The host owns drafts, permissions, and persistence. Escape closes an idle panel. Saving keeps close and save actions disabled. The panel is bounded by the viewport and scrolls its body on narrow screens.", {
    edit: 'Редактирование', 'read-only': 'Только просмотр', server: 'Серверное · аккаунт', lab: 'LAB · шаблон', loading: 'Загрузка', pending: 'Сохранение', error: 'Ошибка',
  }, { title: { control: 'text' }, initiallyOpen: { control: 'boolean' }, withTabs: { control: 'boolean' } }, `import { EntityDetailsDrawer } from './admin-ui';

<EntityDetailsDrawer open={open} title="Сведения" sections={sections}
  readOnly={readOnly} pending={saving} error={saveError} onClose={close} onSave={save} />`),
  render: (args: ComponentProps<typeof DrawerExample>) => <DrawerExample key={args.variant + String(args.initiallyOpen)} {...args} />,
};
type Story = StoryObj<ComponentProps<typeof DrawerExample>>;

export const Playground: Story = { args: { variant: 'edit', title: 'Сведения о записи', initiallyOpen: false, withTabs: false } };
export const ServerPreset: Story = { name: 'On-Prem', args: { variant: 'server' } };
export const LabPreset: Story = { name: 'On-Prem LAB', args: { variant: 'lab', withTabs: true } };

export const Edit: Story = {
  tags: ['regression', '!autodocs'],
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
  tags: ['regression', '!autodocs'],
  name: 'Только просмотр', args: { variant: 'read-only' }, globals: { theme: 'light' },
  play: async context => {
    await open(context);
    await expect(screen.queryByRole('button', { name: 'Сохранить' })).not.toBeInTheDocument();
  },
};
export const Loading: Story = {
  tags: ['regression', '!autodocs'], name: 'Загрузка', args: { variant: 'loading' }, play: open };
export const Error: Story = {
  tags: ['regression', '!autodocs'], name: 'Ошибка сохранения', args: { variant: 'error' }, play: open };
export const Pending: Story = {
  tags: ['regression', '!autodocs'],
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

export const Closed: Story = {
  tags: ['regression', '!autodocs'], name: 'Закрытая панель', args: { variant: 'edit' } };
export const StandardServer: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Серверное · аккаунт', args: { variant: 'server', initiallyOpen: true }, globals: { theme: 'light' },
};
export const Lab: Story = {
  tags: ['regression', '!autodocs'],
  name: 'LAB · шаблон с вкладками', args: { variant: 'lab', initiallyOpen: true, withTabs: true },
  play: async ({ userEvent }) => {
    const dialog = within(await screen.findByRole('dialog'));
    await userEvent.click(dialog.getByRole('button', { name: 'Показать историю' }));
    await expect(dialog.getByRole('tabpanel', { name: 'История' })).toHaveTextContent('История изменений');
  },
};
