import type { ComponentProps } from 'react';
import type { StoryObj } from '@storybook/react-vite';
import { expect, waitFor, screen } from 'storybook/test';
import { ConfirmationDialog } from './index';
import { DialogExample } from './examples/examples';
import { exampleControls } from './examples/story-documentation';

export default {
  title: 'Overlays/Confirmation Dialog',
  component: ConfirmationDialog,
  tags: ['autodocs'],
  ...exampleControls('Confirmation with cancel-first focus, a destructive treatment, and caller-controlled pending and error states.', {
    standard: 'Обычное', destructive: 'Удаление', unsaved: 'Несохранённые изменения', pending: 'Выполнение', error: 'Ошибка',
  }, { title: { control: 'text' }, confirmLabel: { control: 'text' }, cancelLabel: { control: 'text' } }),
  render: (args: ComponentProps<typeof DialogExample>) => <DialogExample key={args.variant } {...args} />,
};
type Story = StoryObj<ComponentProps<typeof DialogExample>>;

export const Standard: Story = {
  name: 'Обычное подтверждение', args: { variant: 'standard' },
  play: async context => {
    await open(context);
    await expect(screen.getByRole('button', { name: 'Отмена' })).toHaveFocus();
    await context.userEvent.click(screen.getByRole('button', { name: 'Применить' }));
    await expect(await context.canvas.findByRole('status', {}, { timeout: 3000 })).toHaveTextContent('Операция подтверждена');
  },
};
export const Destructive: Story = { name: 'Удаление', args: { variant: 'destructive' }, play: open };
export const Unsaved: Story = { name: 'Несохранённые изменения', args: { variant: 'unsaved' }, play: open };
export const Error: Story = { name: 'Ошибка', args: { variant: 'error' }, play: open };
export const Pending: Story = {
  name: 'Выполнение операции', args: { variant: 'pending' },
  play: async context => {
    await open(context);
    await context.userEvent.click(screen.getByRole('button', { name: 'Применить' }));
    await expect(screen.getByRole('button', { name: 'Отмена' })).toBeDisabled();
    await context.userEvent.keyboard('{Escape}');
    await expect(screen.getByRole('progressbar', { name: 'Выполняется операция' })).toBeVisible();
    await expect(await context.canvas.findByRole('status', {}, { timeout: 3000 })).toHaveTextContent('Операция подтверждена');
  },
};

async function open({ canvas, userEvent }: Parameters<NonNullable<Story['play']>>[0]) {
  await userEvent.click(canvas.getByRole('button', { name: 'Открыть подтверждение' }));
  await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());
}
