import type { StoryObj } from '@storybook/react-vite';
import { expect, waitFor, screen, within } from 'storybook/test';
import { GlobalSearch } from './index';
import { SearchExample } from './examples/examples';
import { storyDocumentation } from './examples/story-documentation';

export default {
  title: 'Поиск/GlobalSearch',
  component: GlobalSearch,
  tags: ['autodocs'],
  parameters: storyDocumentation('GlobalSearch'),
  render: SearchExample,
};
type Story = StoryObj<{ variant: string }>;

export const Cloud: Story = {
  name: 'Облачное · выбор с клавиатуры', args: { variant: 'cloud' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Поиск' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Глобальный поиск' }));
    await expect(dialog.getByRole('combobox')).toHaveFocus();
    await userEvent.type(dialog.getByRole('combobox'), 'пример');
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect(await canvas.findByRole('status')).toHaveTextContent('Ирина Примерова');
  },
};
export const Lab: Story = {
  name: 'Серверное (LAB) · закрытие с клавиатуры', args: { variant: 'lab' },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Поиск' });
    await userEvent.click(trigger);
    await waitFor(() => expect(screen.getByRole('option', { name: 'Обзор системы' })).toBeVisible());
    await userEvent.keyboard('{Escape}');
    await expect(trigger).toHaveFocus();
  },
};
export const Empty: Story = { name: 'Нет совпадений', args: { variant: 'empty' }, play: open };
export const Loading: Story = { name: 'Загрузка', args: { variant: 'loading' }, play: open };
export const Error: Story = { name: 'Ошибка', args: { variant: 'error' }, play: open };

async function open({ canvas, userEvent }: Parameters<NonNullable<Story['play']>>[0]) {
  await userEvent.click(canvas.getByRole('button', { name: 'Поиск' }));
  await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());
}
