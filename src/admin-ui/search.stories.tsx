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
  ...exampleControls("A controlled command palette for Cloud and LAB. The host supplies ranked results and handles selections. Standard On-Prem uses section filters. Arrow keys move through results, Enter selects, and Escape closes the dialog. Configure shortcut scope to avoid conflicts with other modal surfaces.", {
    cloud: 'Облачное', lab: 'Серверное (LAB)', initial: 'Ввод запроса', empty: 'Нет совпадений', loading: 'Загрузка', error: 'Ошибка',
  }, { initiallyOpen: { control: 'boolean' }, initialQuery: { control: 'text' }, shortcut: { control: 'select', options: ['control', 'meta'] } }, `import { GlobalSearch } from './admin-ui';

<GlobalSearch open={open} onOpenChange={setOpen} query={query}
  onQueryChange={setQuery} groups={groups} onSelect={navigateToResult} />`),
  render: (args: ComponentProps<typeof SearchExample>) => <SearchExample key={JSON.stringify([args.variant, args.initiallyOpen, args.initialQuery])} {...args} />,
};
type Story = StoryObj<ComponentProps<typeof SearchExample>>;

export const Playground: Story = { args: { variant: 'cloud', initiallyOpen: false } };
export const CloudPreset: Story = { name: 'Cloud', args: { variant: 'cloud' } };
export const LabPreset: Story = { name: 'On-Prem LAB', args: { variant: 'lab' } };

export const Cloud: Story = {
  tags: ['regression', '!autodocs'],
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
  tags: ['regression', '!autodocs'],
  name: 'Серверное (LAB) · закрытие с клавиатуры', args: { variant: 'lab' },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Поиск' });
    await userEvent.click(trigger);
    await waitFor(() => expect(screen.getByRole('option', { name: 'Обзор системы' })).toBeVisible());
    await userEvent.keyboard('{Escape}');
    await expect(trigger).toHaveFocus();
  },
};
export const Empty: Story = {
  tags: ['regression', '!autodocs'], name: 'Нет совпадений', args: { variant: 'empty' }, play: open };
export const Loading: Story = {
  tags: ['regression', '!autodocs'], name: 'Загрузка', args: { variant: 'loading' }, play: open };
export const Error: Story = {
  tags: ['regression', '!autodocs'], name: 'Ошибка', args: { variant: 'error' }, play: open };

async function open({ canvas, userEvent }: Parameters<NonNullable<Story['play']>>[0]) {
  await userEvent.click(canvas.getByRole('button', { name: 'Поиск' }));
  await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());
}

export const Closed: Story = {
  tags: ['regression', '!autodocs'], name: 'Закрытый поиск', args: { variant: 'cloud' } };
export const Initial: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Ввод запроса', args: { variant: 'initial', initiallyOpen: true },
  play: async () => { await waitFor(() => expect(screen.getByText('Введите запрос')).toBeVisible()); },
};
