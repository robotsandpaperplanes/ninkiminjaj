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
  ...exampleControls("Renders the current result page and emits query and selection changes. The host supplies loading, errors, and resolved results for server-side pagination. Cloud, On-Prem and LAB use different records and actions. On narrow screens the table scrolls within its container.", {
    cloud: 'Сотрудники', server: 'Серверное · узлы', lab: 'LAB · шаблоны', loading: 'Загрузка', empty: 'Пусто', 'no-results': 'Нет совпадений', error: 'Ошибка', 'read-only': 'Только просмотр', filtered: 'Фильтрация',
  }, { label: { control: 'text' }, minWidth: { control: { type: 'number', min: 280, max: 1200, step: 40 } }, showFilter: { control: 'boolean' }, emptyMessage: { control: 'text' }, noResultsMessage: { control: 'text' } }, `import { AdminDataTable } from './admin-ui';

<AdminDataTable label="Сотрудники" rows={page.rows} rowId={row => row.id}
  columns={columns} pagination={pagination} loading={loading} />`),
  render: (args: ComponentProps<typeof TableExample>) => <TableExample key={args.variant } {...args} />,
};
type Story = StoryObj<ComponentProps<typeof TableExample>>;

export const Playground: Story = { args: { variant: 'cloud', label: 'Демонстрационные записи', showFilter: true, minWidth: 480 } };
export const CloudPreset: Story = { name: 'Cloud', args: { variant: 'cloud' } };

export const Cloud: Story = {
  tags: ['regression', '!autodocs'],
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
export const Server: Story = { name: 'On-Prem', args: { variant: 'server' } };
export const Lab: Story = { name: 'On-Prem LAB', args: { variant: 'lab' } };
export const Loading: Story = {
  tags: ['regression', '!autodocs'], name: 'Загрузка', args: { variant: 'loading' } };
export const Empty: Story = {
  tags: ['regression', '!autodocs'], name: 'Пусто', args: { variant: 'empty' } };
export const NoResults: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Нет совпадений', args: { variant: 'no-results' },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('Ничего не найдено')).toBeVisible();
    await userEvent.clear(canvas.getByRole('searchbox'));
    await expect(canvas.getByText('Алексей Пример')).toBeVisible();
  },
};
export const ReadOnly: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Только просмотр', args: { variant: 'read-only' }, globals: { theme: 'light' },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('checkbox')).not.toBeInTheDocument();
    await expect(canvas.queryByRole('columnheader', { name: 'Действия' })).not.toBeInTheDocument();
  },
};
export const Error: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Ошибка и повтор', args: { variant: 'error' },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent('Не удалось получить записи.');
    await userEvent.click(canvas.getByRole('button', { name: 'Повторить' }));
    await expect(canvas.getByText('Алексей Пример')).toBeVisible();
  },
};

export const Filters: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Фильтр по записи', args: { variant: 'filtered' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('combobox', { name: 'Запись' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Кирилл Примеров' }));
    await expect(canvas.getByText('Кирилл Примеров', { selector: 'td' })).toBeVisible();
    await expect(canvas.queryByText('Алексей Пример', { selector: 'td' })).not.toBeInTheDocument();
  },
};
