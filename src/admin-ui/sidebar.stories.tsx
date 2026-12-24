import type { ComponentProps } from 'react';
import type { StoryObj } from '@storybook/react-vite';
import { expect, fn, screen } from 'storybook/test';
import { AdminSidebar } from './index';
import { SidebarExample } from './examples/sidebar-example';
import { exampleControls } from './examples/story-documentation';

export default {
  title: 'Navigation/Sidebar',
  component: AdminSidebar,
  tags: ['autodocs'],
  ...exampleControls("Uses the application’s navigation trees and leading icons. Cloud includes Employees and its product branches. On-Prem uses Accounts and server settings. LAB adds System Overview. Long labels wrap with the leading icon aligned to the first line. The trailing element can be hidden, an independent action, an expand chevron, a redirect icon, or a filled warning in the theme's error.main color. The populated states share the same 24px icon box. The host owns routing, expansion, warning state, and the add workflow. Give the rail a bounded height for scrolling. Below 900px the example shows the sidebar in a temporary drawer.", {
    cloud: 'Cloud', server: 'On-Prem', lab: 'On-Prem LAB', long: 'Длинное меню LAB',
  }, {
    heading: { name: 'Организация', control: 'text', table: { category: 'Навигация' } },
    label: { name: 'Название области навигации', control: 'text', table: { category: 'Навигация' } },
    peopleLabel: { name: 'Название пункта сотрудников или аккаунтов', control: 'text', table: { category: 'Навигация' } },
    width: { name: 'Ширина на широком экране', control: { type: 'select', labels: { standard: '240 px', lab: '280 px', cloud: '320 px' } },
      options: ['standard', 'lab', 'cloud'], table: { category: 'Навигация' } },
    initiallyExpanded: { name: 'Раскрыть раздел встреч', control: 'boolean', table: { category: 'Навигация' } },
    showIcons: { name: 'Значки слева', control: 'boolean', table: { category: 'Оформление' } },
    trailingElement: { name: 'Элемент справа', control: { type: 'select', labels: {
      hidden: 'Скрыт', action: 'Действие', expand: 'Раскрытие', redirect: 'Переход', warning: 'Предупреждение',
    } }, options: ['hidden', 'action', 'expand', 'redirect', 'warning'], table: { category: 'Элемент справа' } },
    warningLabel: { name: 'Текст предупреждения', control: 'text', if: { arg: 'trailingElement', eq: 'warning' }, table: { category: 'Элемент справа' } },
    addActionDisabled: { name: 'Кнопка добавления недоступна', control: 'boolean', if: { arg: 'trailingElement', eq: 'action' }, table: { category: 'Элемент справа' } },
  }, `import { AdminSidebar } from './admin-ui';

<AdminSidebar label="Разделы админ-панели" width="cloud" activeId={activeId}
  expandedIds={expandedIds} onToggle={handleToggle}
  groups={[{ id: 'organization', label: organizationName, items: [{
    id: 'employees', label: 'Сотрудники', href: '/cloud/employees', icon: peopleIcon,
    trailingElement: { type: 'action', label: 'Добавить сотрудника', icon: addIcon, onClick: openEmployeeForm },
  }] }]} />`),
  args: { showIcons: true, trailingElement: 'action', warningLabel: 'Требуется внимание', addActionDisabled: false, initiallyExpanded: false,
    onNavigate: fn(), onToggle: fn(), onAddClick: fn() },
  render: (args: ComponentProps<typeof SidebarExample>) => <SidebarExample key={args.variant + String(args.initiallyExpanded)} {...args} />,
};
type Story = StoryObj<ComponentProps<typeof SidebarExample>>;

export const Playground: Story = { args: { variant: 'cloud', initiallyExpanded: false } };
export const CloudPreset: Story = { name: 'Cloud', args: { variant: 'cloud' } };

export const Cloud: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Облачное', args: { variant: 'cloud' },
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole('link', { name: 'Сотрудники' })).toHaveAttribute('aria-current', 'page');
    const domains = canvas.getByRole('button', { name: 'Домены' });
    await expect(domains).toHaveAttribute('aria-disabled', 'true');
    await userEvent.hover(domains);
    await expect(await screen.findByRole('tooltip', { name: 'Раздел пока недоступен' })).toBeVisible();
    await userEvent.unhover(domains);
    await userEvent.click(canvas.getByRole('button', { name: 'Чаты' }));
    await expect(args.onToggle).toHaveBeenCalledWith('chats', true);
    await userEvent.click(canvas.getByRole('link', { name: 'Модерирование' }));
    await expect(canvas.getByRole('link', { name: 'Модерирование' })).toHaveAttribute('aria-current', 'page');
    await expect(args.onNavigate).toHaveBeenCalledWith('chats-moderation');
  },
};
export const StandardServer: Story = { name: 'On-Prem', args: { variant: 'server' } };
export const Lab: Story = { name: 'On-Prem LAB', args: { variant: 'lab' } };
export const Long: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Прокрутка меню LAB', args: { variant: 'long' },
  play: async ({ canvas }) => {
    const nav = canvas.getByRole('navigation');
    await expect(nav.scrollHeight).toBeGreaterThan(nav.clientHeight);
  },
};

export const Expanded: Story = {
  tags: ['regression', '!autodocs'], name: 'Раздел раскрыт', args: { variant: 'lab', initiallyExpanded: true } };

export const IndependentAction: Story = {
  tags: ['regression', '!autodocs'], name: 'Кнопка добавления сотрудника', args: { variant: 'cloud' },
  play: async ({ args, canvas, userEvent }) => {
    const employees = canvas.getByRole('link', { name: 'Сотрудники' });
    const add = canvas.getByRole('button', { name: 'Добавить сотрудника' });
    employees.focus();
    await userEvent.tab();
    await expect(add).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onAddClick).toHaveBeenCalledExactlyOnceWith('Добавить сотрудника');
    await expect(args.onNavigate).not.toHaveBeenCalled();
    await expect(employees).toHaveAttribute('aria-current', 'page');
    await userEvent.click(employees);
    await expect(args.onNavigate).toHaveBeenCalledExactlyOnceWith('employees');
    await expect(args.onAddClick).toHaveBeenCalledTimes(1);
  },
};

export const WrappedAction: Story = {
  tags: ['regression', '!autodocs'], name: 'Двухстрочный пункт с кнопкой',
  args: { variant: 'server', width: 'standard', peopleLabel: 'Учётные записи команды' },
  play: async ({ args, canvas }) => {
    const row = canvas.getByRole('link', { name: args.peopleLabel });
    const label = canvas.getByText('Учётные записи команды');
    const lineHeight = parseFloat(getComputedStyle(label).lineHeight);
    const text = label.getBoundingClientRect();
    const icon = row.querySelector('.MuiListItemIcon-root')!.getBoundingClientRect();
    await expect(text.height).toBeCloseTo(2 * lineHeight, 0);
    await expect(icon.top + icon.height / 2).toBeCloseTo(text.top + lineHeight / 2, 0);
    await expect(canvas.getByRole('button', { name: 'Добавить аккаунт' })).toBeVisible();
  },
};

export const WarningIndicator: Story = {
  tags: ['regression', '!autodocs'], name: 'Предупреждение справа',
  args: { variant: 'server', trailingElement: 'warning', warningLabel: 'Требуется внимание' },
  play: async ({ args, canvas, userEvent }) => {
    const accounts = canvas.getByRole('link', { name: 'Аккаунты' });
    const warning = accounts.querySelector('svg');
    await expect(warning).toBeVisible();
    await expect(accounts).toHaveAttribute('aria-description', 'Требуется внимание');
    await expect(canvas.queryByRole('button', { name: 'Добавить аккаунт' })).not.toBeInTheDocument();
    await userEvent.hover(warning!);
    await expect(await screen.findByRole('tooltip', { name: 'Требуется внимание' })).toBeVisible();
    await userEvent.unhover(warning!);
    await userEvent.click(accounts);
    await expect(accounts).toHaveAttribute('aria-current', 'page');
    await expect(args.onNavigate).toHaveBeenCalledExactlyOnceWith('accounts');
    await expect(args.onAddClick).not.toHaveBeenCalled();
  },
};

export const HiddenTrailingElement: Story = {
  tags: ['regression', '!autodocs'], name: 'Без элемента справа',
  args: { variant: 'cloud', trailingElement: 'hidden' },
  play: async ({ canvas }) => {
    const employees = canvas.getByRole('link', { name: 'Сотрудники' });
    await expect(employees.querySelector('svg')).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Добавить сотрудника' })).not.toBeInTheDocument();
    await expect(employees).toHaveAttribute('aria-current', 'page');
  },
};

export const ExpandTrailingElement: Story = {
  tags: ['regression', '!autodocs'], name: 'Раскрытие справа',
  args: { variant: 'cloud', trailingElement: 'expand' },
  play: async ({ args, canvas, userEvent }) => {
    const employees = canvas.getByRole('button', { name: 'Сотрудники' });
    await expect(employees).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(employees);
    await expect(employees).toHaveAttribute('aria-expanded', 'true');
    await expect(args.onToggle).toHaveBeenCalledWith('employees-expand', true);
    const list = canvas.getByRole('link', { name: 'Список сотрудников' });
    await userEvent.click(list);
    await expect(list).toHaveAttribute('aria-current', 'page');
    await expect(args.onNavigate).toHaveBeenCalledExactlyOnceWith('employees');
  },
};

export const RedirectTrailingElement: Story = {
  tags: ['regression', '!autodocs'], name: 'Переход справа',
  args: { variant: 'server', trailingElement: 'redirect' },
  play: async ({ args, canvas, userEvent }) => {
    const accounts = canvas.getByRole('link', { name: 'Аккаунты' });
    await expect(accounts.querySelectorAll('span[aria-hidden="true"]').length).toBe(3);
    await expect(canvas.queryByRole('button', { name: 'Добавить аккаунт' })).not.toBeInTheDocument();
    await userEvent.click(accounts);
    await expect(accounts).toHaveAttribute('aria-current', 'page');
    await expect(args.onNavigate).toHaveBeenCalledExactlyOnceWith('accounts');
    await expect(args.onAddClick).not.toHaveBeenCalled();
  },
};

export const MobileDrawer: Story = {
  tags: ['regression', '!autodocs'], name: 'Мобильное меню LAB', args: { variant: 'lab' },
  globals: { viewport: { value: 'phone', isRotated: false } },
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole('button', { name: 'Открыть меню' });
    await userEvent.click(toggle);
    const drawer = await screen.findByRole('dialog', { name: 'Разделы админ-панели' });
    await expect(drawer).toBeVisible();
    await expect(screen.getByRole('link', { name: 'Обзор системы' })).toHaveAttribute('aria-current', 'page');
    await expect(screen.getByRole('button', { name: 'Добавить аккаунт' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toHaveFocus();
  },
};
