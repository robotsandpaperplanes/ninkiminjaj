import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { expect, fn, screen, waitFor, within } from 'storybook/test';
import { AdminAppHeader } from './index';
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
    docs: { description: { component: 'Global toolbar using the application’s brand, mode selector, responsive search trigger and MUI theme. The host supplies actions, menu content, and navigation.' } },
    controls: { include: [
      'mode', 'brandType', 'customLogoSrc', 'customLogoAlt', 'appearance', 'showMobileNavigation',
      'showThemeToggle', 'showNotifications', 'showPrototypeScenarios', 'showProfile', 'showAddEmployee', 'showGlobalSearch', 'showSystemOverview',
    ] },
  },
  argTypes: {
    mode: { control: { type: 'select', labels: { cloud: 'Cloud', 'on-prem': 'On-Prem', 'on-prem-lab': 'On-Prem LAB' } }, options: ['cloud', 'on-prem', 'on-prem-lab'] },
    brandType: { control: { type: 'select', labels: { 'mts-link': 'МТС Линк', corporate: 'Корпоративный' } }, options: ['mts-link', 'corporate'] },
    customLogoSrc: { control: 'text', description: 'URL of the corporate logo image.' },
    customLogoAlt: { control: 'text', description: 'Alternative text for the corporate logo.' },
    appearance: { control: { type: 'select', labels: { light: 'Светлая', dark: 'Тёмная' } }, options: ['light', 'dark'] },
    showMobileNavigation: { control: 'boolean' },
    showThemeToggle: { control: 'boolean' },
    showNotifications: { control: 'boolean' },
    showPrototypeScenarios: { control: 'boolean' },
    showProfile: { control: 'boolean' },
    showAddEmployee: { control: 'boolean' },
    showGlobalSearch: { control: 'boolean' },
    showSystemOverview: { control: 'boolean' },
  },
  args: {
    mode: 'cloud', brandType: 'mts-link', appearance: 'dark', customLogoSrc: '', customLogoAlt: 'Логотип организации',
    showMobileNavigation: true, showThemeToggle: true, showNotifications: true, showPrototypeScenarios: true,
    showProfile: true, showGlobalSearch: true, showSystemOverview: false, showAddEmployee: false,
    onModeChange: fn(), onComponents: fn(), onAppearanceChange: fn(), onNotificationsClick: fn(), onAddEmployeeClick: fn(),
  },
  render: function Render(args) {
    const [, updateArgs] = useArgs<HeaderStoryArgs>();
    return <HeaderExample {...args}
      onModeChange={mode => { args.onModeChange?.(mode); updateArgs({ mode }); }}
      onAppearanceChange={appearance => { args.onAppearanceChange?.(appearance); updateArgs({ appearance }); }} />;
  },
} satisfies Meta<HeaderStoryArgs>;
export default meta;
type Story = StoryObj<HeaderStoryArgs>;

const mobileViewport = { value: 'phone', isRotated: false };
const tabletViewport = { value: 'tablet', isRotated: false };

export const Cloud: Story = {
  name: 'Cloud',
  play: async ({ canvas }) => {
    await expect(canvas.getByAltText('МТС Линк')).toHaveAttribute('src', '/brand/mts-link.svg');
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
  name: 'Корпоративный логотип',
  args: { brandType: 'corporate', customLogoSrc: defaultLogo, appearance: 'light', showLogoUpload: true },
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
  name: 'Корпоративный логотип не задан',
  args: { brandType: 'corporate', showLogoUpload: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByAltText('МТС Линк')).toHaveAttribute('src', '/brand/mts-link.svg');
    await expect(canvas.getByText(/Пока используется логотип МТС Линк/)).toBeVisible();
  },
};

export const Minimal: Story = {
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
  name: 'Светлая тема', args: { appearance: 'light' },
  play: async ({ canvas }) => {
    await expect(canvas.getByAltText('МТС Линк')).toHaveAttribute('src', defaultLogo);
    await expect(canvas.getByRole('button', { name: 'Включить тёмную тему' })).toBeInTheDocument();
  },
};

export const DarkAppearance: Story = {
  name: 'Тёмная тема',
  play: async ({ canvas }) => {
    await expect(canvas.getByAltText('МТС Линк')).toHaveAttribute('src', '/brand/mts-link.svg');
    await expect(canvas.getByRole('button', { name: 'Включить светлую тему' })).toBeInTheDocument();
  },
};

export const ThemeToggle: Story = {
  name: 'Переключение темы',
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Включить светлую тему' }));
    await expect(args.onAppearanceChange).toHaveBeenCalledWith('light');
    await expect(canvas.getByAltText('МТС Линк')).toHaveAttribute('src', defaultLogo);
    await userEvent.click(canvas.getByRole('button', { name: 'Включить тёмную тему' }));
    await expect(args.onAppearanceChange).toHaveBeenLastCalledWith('dark');
    await expect(canvas.getByAltText('МТС Линк')).toHaveAttribute('src', '/brand/mts-link.svg');
  },
};

export const Mobile: Story = { name: 'Телефон', args: allActions, globals: { viewport: mobileViewport } };
export const Tablet: Story = { name: 'Планшет', args: { mode: 'on-prem-lab', showSystemOverview: true }, globals: { viewport: tabletViewport } };

export const LongCorporateLogo: Story = {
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
  name: 'On-Prem · добавление сотрудника',
  args: { mode: 'on-prem', showGlobalSearch: false, showAddEmployee: true },
};

export const OverviewDisabled: Story = {
  name: 'On-Prem LAB · обзор недоступен',
  args: { mode: 'on-prem-lab', showSystemOverview: true, systemOverview: { open: false, disabled: true, onToggle: fn() } },
  play: async ({ canvas }) => { await expect(canvas.getByRole('button', { name: 'Обзор системы' })).toBeDisabled(); },
};

export const ModeSelection: Story = {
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
  name: 'Выбор сценария прототипа',
  args: { mode: 'on-prem', showGlobalSearch: false },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Сценарии прототипа' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Данные временно недоступны' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Данные временно недоступны');
  },
};
