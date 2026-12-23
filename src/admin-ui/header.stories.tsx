import { useState } from 'react';
import { ThemeProvider } from '@mui/material';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs, useGlobals } from 'storybook/preview-api';
import { expect, fn, screen, waitFor, within } from 'storybook/test';
import { makeTheme } from '../theme';
import { storybookFontFamily } from '../../.storybook/typography';
import { AdminAppHeader, type AdminHeaderAppearance } from './index';
import { HeaderExample, type HeaderStoryArgs } from './examples/header-example';

const defaultLogo = '/brand/mts-link-dark.svg';
// A neutral, wide test fixture without a customer identity.
const wideLogo = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="48" viewBox="0 0 600 48"><rect width="600" height="48" rx="4" fill="#e0e0e0"/><text x="300" y="34" text-anchor="middle" fill="#222" font-family="sans-serif" font-size="32">Образец логотипа</text></svg>',
);

const meta = {
  title: 'Navigation/App Header',
  component: AdminAppHeader,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: { component: 'Compose the admin toolbar with branding, navigation, and host actions. Cloud and LAB include global search, while LAB adds System Overview. Standard On-Prem uses section search. The keyboard-accessible selector and profile menu route actions through callbacks. At narrow widths, actions wrap and notifications hide below 600px. The theme button updates the preview toolbar theme.' },
      integration: `import { AdminAppHeader } from './admin-ui';

<AdminAppHeader
  mode={mode}
  onModeChange={navigate}
  onAppearanceChange={setAppearance}
  onNotificationsClick={openNotifications}
  search={globalSearch}
  prototypeScenarios={scenarios}
/>`,
    },
    controls: { include: [
      'mode', 'brandType', 'customLogoSrc', 'customLogoAlt', 'showMobileNavigation',
      'showThemeToggle', 'showNotifications', 'showPrototypeScenarios', 'showProfile', 'showAddEmployee', 'showGlobalSearch', 'showSystemOverview',
    ] },
  },
  argTypes: {
    mode: { table: { category: 'Платформа' }, control: { type: 'select', labels: { cloud: 'Cloud', 'on-prem': 'On-Prem', 'on-prem-lab': 'On-Prem LAB' } }, options: ['cloud', 'on-prem', 'on-prem-lab'] },
    brandType: { table: { category: 'Бренд' }, control: { type: 'select', labels: { 'mts-link': 'МТС Линк', corporate: 'Корпоративный' } }, options: ['mts-link', 'corporate'] },
    customLogoSrc: { table: { category: 'Бренд' }, control: 'text', description: 'URL of the corporate logo image.' },
    customLogoAlt: { table: { category: 'Бренд' }, control: 'text', description: 'Alternative text for the corporate logo.' },
    showMobileNavigation: { table: { category: 'Платформа' }, control: 'boolean' },
    showThemeToggle: { table: { category: 'Действия' }, control: 'boolean' },
    showNotifications: { table: { category: 'Действия' }, control: 'boolean' },
    showPrototypeScenarios: { table: { category: 'Действия' }, control: 'boolean' },
    showProfile: { table: { category: 'Действия' }, control: 'boolean' },
    showAddEmployee: { table: { category: 'Действия' }, control: 'boolean' },
    showGlobalSearch: { table: { category: 'Действия' }, control: 'boolean' },
    showSystemOverview: { table: { category: 'Действия' }, control: 'boolean' },
  },
  args: {
    mode: 'cloud', brandType: 'mts-link', customLogoSrc: '', customLogoAlt: 'Логотип организации',
    showMobileNavigation: true, showThemeToggle: true, showNotifications: true, showPrototypeScenarios: true,
    showProfile: true, showGlobalSearch: true, showSystemOverview: false, showAddEmployee: false,
    onModeChange: fn(), onComponents: fn(), onAppearanceChange: fn(), onNotificationsClick: fn(), onAddEmployeeClick: fn(),
  },
  render: function Render(args) {
    const [, updateArgs] = useArgs<HeaderStoryArgs>();
    const [, updateGlobals] = useGlobals();
    return <HeaderExample {...args}
      onModeChange={mode => { args.onModeChange?.(mode); updateArgs({ mode }); }}
      onAppearanceChange={appearance => { args.onAppearanceChange?.(appearance); updateGlobals({ theme: appearance }); }} />;
  },
} satisfies Meta<HeaderStoryArgs>;
export default meta;
type Story = StoryObj<HeaderStoryArgs>;

const mobileViewport = { value: 'phone', isRotated: false };
const tabletViewport = { value: 'tablet', isRotated: false };

export const Playground: Story = { args: { showLogoUpload: true } };

export const Cloud: Story = {
  name: 'Cloud',
  play: async ({ canvas, globals }) => {
    await expect(canvas.getByAltText('МТС Линк')).toHaveAttribute('src', globals.theme === 'light' ? defaultLogo : '/brand/mts-link.svg');
    await expect(canvas.getByRole('button', { name: /^Глобальный поиск/ })).toHaveAttribute('aria-keyshortcuts');
    await expect(canvas.queryByRole('button', { name: 'Обзор системы' })).not.toBeInTheDocument();
  },
};

export const StandardServer: Story = {
  name: 'On-Prem', args: { mode: 'on-prem', showGlobalSearch: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: /^Глобальный поиск/ })).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Добавить сотрудника' })).not.toBeInTheDocument();
  },
};

export const Lab: Story = { name: 'On-Prem LAB', args: { mode: 'on-prem-lab', showSystemOverview: true } };

export const CorporateBranding: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Корпоративный логотип',
  args: { brandType: 'corporate', customLogoSrc: defaultLogo, showLogoUpload: true },
  globals: { theme: 'light' },
  play: async ({ canvas, userEvent }) => {
    const logo = canvas.getByRole('img', { name: 'Логотип организации' });
    await expect(logo).toHaveAttribute('src', defaultLogo);
    await expect(canvas.queryByAltText('МТС Линк')).not.toBeInTheDocument();
    const file = new File(['<svg xmlns="http://www.w3.org/2000/svg" width="100" height="24"><rect width="100" height="24"/></svg>'],
      'logo.svg', { type: 'image/svg+xml' });
    await userEvent.upload(canvas.getByLabelText('Загрузить логотип'), file);
    await waitFor(() => expect(logo).toHaveAttribute('src', expect.stringMatching(/^blob:/)));
    await userEvent.click(canvas.getByRole('button', { name: 'Убрать файл' }));
    await waitFor(() => expect(logo).toHaveAttribute('src', defaultLogo));
  },
};

export const CorporateFallback: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Корпоративный логотип не задан',
  args: { brandType: 'corporate', showLogoUpload: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByAltText('МТС Линк')).toHaveAttribute('src', '/brand/mts-link.svg');
    await expect(canvas.getByText(/Пока используется логотип МТС Линк/)).toBeVisible();
  },
};

export const Minimal: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Минимальная панель',
  args: { showMobileNavigation: false, showThemeToggle: false, showNotifications: false, showPrototypeScenarios: false,
    showGlobalSearch: false, showSystemOverview: false, showAddEmployee: false },
  play: async ({ canvas, userEvent }) => {
    const header = within(canvas.getByRole('banner'));
    await expect(header.getAllByRole('button')).toHaveLength(2);
    const profile = header.getByRole('button', { name: 'Профиль и оформление' });
    await userEvent.click(profile);
    const menu = await screen.findByRole('menu', { name: 'Профиль и оформление' });
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Светлая тема' })).toBeVisible());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(profile).toHaveFocus());
  },
};

const allActions = {
  mode: 'on-prem-lab', showThemeToggle: true, showNotifications: true, showPrototypeScenarios: true,
  showProfile: true, showAddEmployee: true, showGlobalSearch: true, showSystemOverview: true,
} as const;

export const AllActionsEnabled: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Все действия',
  args: allActions,
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Добавить сотрудника' }));
    await expect(args.onAddEmployeeClick).toHaveBeenCalledTimes(1);
    await userEvent.click(canvas.getByRole('button', { name: 'Уведомления' }));
    await expect(args.onNotificationsClick).toHaveBeenCalledTimes(1);
    await expect(canvas.getByRole('status')).toHaveTextContent('Новых уведомлений нет');
    const overview = canvas.getByRole('button', { name: 'Обзор системы' });
    await expect(overview).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(overview);
    await expect(overview).toHaveAttribute('aria-expanded', 'true');
    await expect(overview).toHaveClass('MuiIconButton-colorPrimary');
    await userEvent.click(canvas.getByRole('button', { name: /^Глобальный поиск/ }));
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'Глобальный поиск' })).toBeVisible());
    await userEvent.keyboard('{Escape}');
  },
};

export const LightAppearance: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Светлая тема', globals: { theme: 'light' },
  play: async ({ canvas }) => {
    await expect(canvas.getByAltText('МТС Линк')).toHaveAttribute('src', defaultLogo);
    await expect(canvas.getByRole('button', { name: 'Включить тёмную тему' })).toBeInTheDocument();
  },
};

export const DarkAppearance: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Тёмная тема',
  play: async ({ canvas }) => {
    await expect(canvas.getByAltText('МТС Линк')).toHaveAttribute('src', '/brand/mts-link.svg');
    await expect(canvas.getByRole('button', { name: 'Включить светлую тему' })).toBeInTheDocument();
  },
};

const testThemes = { dark: makeTheme(true, storybookFontFamily), light: makeTheme(false, storybookFontFamily) };

// Portable stories have no manager to apply UPDATE_GLOBALS.
function ThemeCallbackExample({ onAppearanceChange, ...args }: HeaderStoryArgs) {
  const [theme, setTheme] = useState<AdminHeaderAppearance>('dark');
  return <ThemeProvider theme={testThemes[theme]}>
    <HeaderExample {...args} onAppearanceChange={next => { setTheme(next); onAppearanceChange?.(next); }} />
  </ThemeProvider>;
}

export const ThemeToggle: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Переключение темы',
  globals: { theme: 'dark' },
  render: args => <ThemeCallbackExample {...args} />,
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Включить светлую тему' }));
    await expect(args.onAppearanceChange).toHaveBeenCalledWith('light');
    await expect(canvas.getByAltText('МТС Линк')).toHaveAttribute('src', defaultLogo);
    await userEvent.click(canvas.getByRole('button', { name: 'Включить тёмную тему' }));
    await expect(args.onAppearanceChange).toHaveBeenLastCalledWith('dark');
    await expect(canvas.getByAltText('МТС Линк')).toHaveAttribute('src', '/brand/mts-link.svg');
  },
};

export const Mobile: Story = {
  tags: ['regression', '!autodocs'], name: 'Телефон', args: allActions, globals: { viewport: mobileViewport } };
export const Tablet: Story = {
  tags: ['regression', '!autodocs'], name: 'Планшет', args: { mode: 'on-prem-lab', showSystemOverview: true }, globals: { viewport: tabletViewport } };

export const LongCorporateLogo: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Широкий корпоративный логотип',
  args: { ...allActions, brandType: 'corporate', customLogoSrc: wideLogo, showLogoUpload: true },
  globals: { viewport: { value: 'compactPhone', isRotated: false } },
  play: async ({ canvas }) => {
    const logo = canvas.getByRole('img', { name: 'Логотип организации' });
    await waitFor(() => expect((logo as HTMLImageElement).naturalWidth).toBe(600));
    await expect(logo.getBoundingClientRect().width).toBeLessThanOrEqual(128);
  },
};

export const OnPremEmployeeAction: Story = {
  tags: ['regression', '!autodocs'],
  name: 'On-Prem · добавление сотрудника',
  args: { mode: 'on-prem', showGlobalSearch: false, showAddEmployee: true },
};

export const OverviewDisabled: Story = {
  tags: ['regression', '!autodocs'],
  name: 'On-Prem LAB · обзор недоступен',
  args: { mode: 'on-prem-lab', showSystemOverview: true, systemOverview: { open: false, disabled: true, onToggle: fn() } },
  play: async ({ canvas }) => { await expect(canvas.getByRole('button', { name: 'Обзор системы' })).toBeDisabled(); },
};

export const ModeSelection: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Переключение режима',
  play: async ({ args, canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Режим администрирования: Cloud' });
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect(args.onModeChange).toHaveBeenCalledWith('on-prem');
    await expect(canvas.getByRole('button', { name: 'Режим администрирования: On-prem' })).toHaveFocus();
    await userEvent.click(canvas.getByRole('button', { name: 'Режим администрирования: On-prem' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Компоненты' }));
    await expect(args.onComponents).toHaveBeenCalledTimes(1);
  },
};

export const PrototypeScenarios: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Выбор сценария прототипа',
  args: { mode: 'on-prem', showGlobalSearch: false },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Сценарии прототипа' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Данные временно недоступны' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Данные временно недоступны');
  },
};
