import type { ComponentProps } from 'react';
import type { StoryObj } from '@storybook/react-vite';
import { expect, screen } from 'storybook/test';
import { AdminDataTable } from './index';
import { TableExample } from './examples/examples';
import { exampleControls } from './examples/story-documentation';

export default {
  title: 'Data Display/Data Table',
  component: AdminDataTable,
  tags: ['autodocs'],
  ...exampleControls('Controlled table. Supply the currently resolved page, filter and sort state, selection, and request status.', {
    cloud: 'Сотрудники', server: 'Серверное · узлы', lab: 'LAB · шаблоны', loading: 'Загрузка', empty: 'Пусто', 'no-results': 'Нет совпадений', error: 'Ошибка', 'read-only': 'Только просмотр', filtered: 'Фильтрация',
  }, { label: { control: 'text' }, minWidth: { control: { type: 'number', min: 280, max: 1200, step: 40 } }, showFilter: { control: 'boolean' } }),
  render: (args: ComponentProps<typeof TableExample>) => <TableExample key={args.variant } {...args} />,
};
type Story = StoryObj<ComponentProps<typeof TableExample>>;

export const Cloud: Story = {
  name: 'Сотрудники · сортировка, выбор и страницы', args: { variant: 'cloud' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Выбрать строки на странице' }));
    await expect(canvas.getByRole('checkbox', { name: 'Выбрать — Алексей Пример' })).toBeChecked();
    await userEvent.click(canvas.getByRole('button', { name: 'Следующая страница' }));
    await expect(canvas.getByText('Кирилл Примеров')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Предыдущая страница' }));
    await expect(canvas.getByRole('checkbox', { name: 'Выбрать — Алексей Пример' })).toBeChecked();
    await userEvent.click(canvas.getByRole('button', { name: 'Название' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Название' }));
    await expect(canvas.getByRole('columnheader', { name: 'Название' })).toHaveAttribute('aria-sort', 'descending');
    await userEvent.click(canvas.getByRole('button', { name: 'Открыть — Кирилл Примеров' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Кирилл Примеров');
  },
};
export const Server: Story = { name: 'Серверное · узлы', args: { variant: 'server' } };
export const Lab: Story = { name: 'LAB · шаблоны', args: { variant: 'lab' } };
export const Loading: Story = { name: 'Загрузка', args: { variant: 'loading' } };
export const Empty: Story = { name: 'Пусто', args: { variant: 'empty' } };
export const NoResults: Story = {
  name: 'Нет совпадений', args: { variant: 'no-results' },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('Ничего не найдено')).toBeVisible();
    await userEvent.clear(canvas.getByRole('searchbox'));
    await expect(canvas.getByText('Алексей Пример')).toBeVisible();
  },
};
export const ReadOnly: Story = {
  name: 'Только просмотр', args: { variant: 'read-only' }, globals: { theme: 'light' },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('checkbox')).not.toBeInTheDocument();
    await expect(canvas.queryByRole('columnheader', { name: 'Действия' })).not.toBeInTheDocument();
  },
};
export const Error: Story = {
  name: 'Ошибка и повтор', args: { variant: 'error' },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent('Не удалось получить записи.');
    await userEvent.click(canvas.getByRole('button', { name: 'Повторить' }));
    await expect(canvas.getByText('Алексей Пример')).toBeVisible();
  },
};

export const Filters: Story = {
  name: 'Фильтр по записи', args: { variant: 'filtered' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('combobox', { name: 'Запись' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Кирилл Примеров' }));
    await expect(canvas.getByText('Кирилл Примеров', { selector: 'td' })).toBeVisible();
    await expect(canvas.queryByText('Алексей Пример', { selector: 'td' })).not.toBeInTheDocument();
  },
};
