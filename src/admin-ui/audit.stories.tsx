import { Button } from '@mui/material';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { AuditEventDetails } from './index';

const openRole = fn();
const meta = {
  title: 'Audit/Audit Event Details',
  component: AuditEventDetails,
  tags: ['autodocs'],
  args: { timestamp: { label: '22 декабря 2026, 11:30 (МСК)', dateTime: '2026-12-22T11:30:00+03:00' }, headingLevel: 'h2' },
  argTypes: {
    actor: { control: false }, target: { control: false }, result: { control: false },
    timestamp: { control: false }, changes: { control: false }, metadata: { control: false }, actions: { control: false },
  },
  parameters: { docs: { description: { component: 'Structured display for mapped event or operation data. The host supplies timestamps, identity, outcome, and displayable metadata.' } } },
} satisfies Meta<typeof AuditEventDetails>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Cloud: Story = {
  name: 'Облачное · изменение роли',
  args: {
    eventId: 'demo-audit-01', actor: 'Демо-администратор', target: 'Роль «Модератор»',
    eventType: 'Изменение прав роли', result: { label: 'Успешно', color: 'success' },
    changes: [{ label: 'Модерация каналов', before: 'Нет доступа', after: 'Разрешено' }],
    metadata: [{ id: 'source', label: 'Источник', value: 'Демонстрационный сценарий' }],
    actions: <Button onClick={openRole}>Открыть роль</Button>,
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('table', { name: 'Изменения' })).toHaveTextContent('Нет доступа');
    await userEvent.click(canvas.getByRole('button', { name: 'Открыть роль' }));
    await expect(openRole).toHaveBeenCalled();
  },
};
export const ServerReport: Story = {
  name: 'Серверное · диагностический отчёт', globals: { theme: 'light' },
  args: {
    actor: 'Администратор сервера', target: 'Узел 01', eventType: 'Формирование диагностического пакета',
    result: { label: 'Готов', color: 'success' },
    metadata: [{ id: 'archive', label: 'Архив', value: 'diagnostics-demo.zip' }],
  },
};
export const LabOperation: Story = {
  name: 'LAB · частичное выполнение',
  args: {
    actor: 'Администратор сервера', target: 'Демонстрационная установка', eventType: 'Проверка компонентов',
    result: { label: 'Частично выполнено', color: 'warning' },
    notice: 'Результат по одному узлу недоступен.',
    metadata: [{ id: 'targets', label: 'Проверено узлов', value: '2 из 3' }],
  },
};
