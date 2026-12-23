import type { ComponentProps } from 'react';
import type { StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor, screen, within } from 'storybook/test';
import { GlobalSearch } from './index';
import { SearchExample } from './examples/examples';
import { exampleControls } from './examples/story-documentation';

export default {
  title: 'Search/Global Search',
  component: GlobalSearch,
  tags: ['autodocs'],
  args: { onResultSelect: fn() },
  ...exampleControls('Controlled command palette. The host supplies matching results, selection handling and shortcut scope.', {
    cloud: 'Облачное', lab: 'Серверное (LAB)', initial: 'Ввод запроса', empty: 'Нет совпадений', loading: 'Загрузка', error: 'Ошибка',
  }, { initiallyOpen: { control: 'boolean' }, shortcut: { control: 'select', options: ['control', 'meta'] } }),
  render: (args: ComponentProps<typeof SearchExample>, { viewMode }: { viewMode: string }) => <SearchExample key={args.variant + String(args.initiallyOpen)} {...args} initiallyOpen={viewMode === 'docs' ? false : args.initiallyOpen} />,
};
type Story = StoryObj<ComponentProps<typeof SearchExample>>;

export const Cloud: Story = {
  name: 'Облачное · выбор с клавиатуры', args: { variant: 'cloud' },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Поиск' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Глобальный поиск' }));
    await expect(dialog.getByRole('combobox')).toHaveFocus();
    await userEvent.type(dialog.getByRole('combobox'), 'пример');
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect(await canvas.findByRole('status')).toHaveTextContent('Ирина Примерова');
    await expect(args.onResultSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'irina' }));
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

export const Closed: Story = { name: 'Закрытый поиск', args: { variant: 'cloud' } };
export const Initial: Story = {
  name: 'Ввод запроса', args: { variant: 'initial', initiallyOpen: true },
  play: async () => { await waitFor(() => expect(screen.getByText('Введите запрос')).toBeVisible()); },
};
