import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { EffectivePermissionsView, type EffectivePermissionRow } from './index';

const openOverride = fn();
const cloudPermissions: readonly EffectivePermissionRow[] = [
  {
    id: 'channels', label: 'Создание каналов', inherited: 'Разрешено',
    effective: { label: 'Запрещено', color: 'error' }, override: 'Запрещено',
    sources: [{ id: 'group', label: 'Группа «Проект»', contribution: 'Разрешено' }],
    overrideAction: { label: 'Изменить', onClick: openOverride },
  },
  {
    id: 'meetings', label: 'Создание встреч', inherited: 'Разрешено',
    effective: { label: 'Разрешено', color: 'success' },
    sources: [{ id: 'role', label: 'Роль «Участник»', contribution: 'Разрешено' }],
  },
];
const meta = {
  title: 'Access Management/Effective Permissions',
  component: EffectivePermissionsView,
  tags: ['autodocs'],
  args: { label: 'Итоговые права', error: '', loading: false, readOnly: false },
  argTypes: { permissions: { control: false }, onRetry: { control: false } },
  parameters: { docs: { description: { component: 'Displays resolved permissions and sources. The caller supplies results and which override actions are available.' } } },
} satisfies Meta<typeof EffectivePermissionsView>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Cloud: Story = {
  name: 'Облачное · индивидуальное разрешение',
  args: { permissions: cloudPermissions },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Изменить — Создание каналов' }));
    await expect(openOverride).toHaveBeenCalledTimes(1);
  },
};
export const CloudReadOnly: Story = {
  name: 'Облачное · просмотр', args: { permissions: cloudPermissions, readOnly: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Группа «Проект»')).toBeVisible();
    await expect(canvas.queryByRole('button', { name: /Изменить/ })).not.toBeInTheDocument();
  },
};
export const ServerProjection: Story = {
  name: 'Серверное · пример отображения доступа', globals: { theme: 'light' },
  args: { readOnly: true, permissions: [
    { id: 'account', label: 'Доступ к аккаунту', effective: { label: 'Активен' } },
  ] },
};
export const LabUnavailable: Story = {
  name: 'LAB · нет сведений об источниках',
  args: { readOnly: true, permissions: [] },
};
