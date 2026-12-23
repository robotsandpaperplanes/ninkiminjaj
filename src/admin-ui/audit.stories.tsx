import { Button } from '@mui/material';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { AuditEventDetails, type AuditEventDetailsProps } from './index';
import { playgroundControls } from './examples/story-documentation';

const openRole = fn();
const meta = {
  title: 'Audit/Audit Event Details',
  component: AuditEventDetails,
  tags: ['autodocs'],
  args: { timestamp: { label: '22 декабря 2026, 11:30 (МСК)', dateTime: '2026-12-22T11:30:00+03:00' }, headingLevel: 'h2' },
  ...playgroundControls(
    'Displays event identity, outcome, and before-and-after changes. Cloud role events, server reports, and LAB operations share the presentation. The host supplies formatted timestamps, metadata, and actions. Choose the heading level for the surrounding page and let long values wrap.',
    `import { AuditEventDetails } from './admin-ui';

<AuditEventDetails actor={actor} target={target} timestamp={timestamp}
  eventType="Изменение прав роли" result={result} changes={changes} />`,
    { eventId: { control: 'text' }, eventType: { control: 'text' }, notice: { control: 'text' },
      headingLevel: { control: 'select', options: ['h2', 'h3', 'h4'] } },
  ),
} satisfies Meta<typeof AuditEventDetails>;
export default meta;
type Story = StoryObj<typeof meta>;

const cloudEvent = {
    eventId: 'demo-audit-01', actor: 'Демо-администратор', target: 'Роль «Модератор»',
    eventType: 'Изменение прав роли', result: { label: 'Успешно', color: 'success' },
    changes: [{ label: 'Модерация каналов', before: 'Нет доступа', after: 'Разрешено' }],
    metadata: [{ id: 'source', label: 'Источник', value: 'Демонстрационный сценарий' }],
    actions: <Button onClick={openRole}>Открыть роль</Button>,
  } satisfies Partial<AuditEventDetailsProps>;

export const Playground: Story = { args: { ...cloudEvent, notice: '' } };
export const CloudPreset: Story = { name: 'Cloud', args: cloudEvent };

export const Cloud: Story = {
  tags: ['regression', '!autodocs'],
  name: 'Облачное · изменение роли',
  args: cloudEvent,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('table', { name: 'Изменения' })).toHaveTextContent('Нет доступа');
    await userEvent.click(canvas.getByRole('button', { name: 'Открыть роль' }));
    await expect(openRole).toHaveBeenCalled();
  },
};
export const ServerReport: Story = {
  name: 'On-Prem',
  args: {
    actor: 'Администратор сервера', target: 'Узел 01', eventType: 'Формирование диагностического пакета',
    result: { label: 'Готов', color: 'success' },
    metadata: [{ id: 'archive', label: 'Архив', value: 'diagnostics-demo.zip' }],
  },
};
export const LabOperation: Story = {
  name: 'On-Prem LAB',
  args: {
    actor: 'Администратор сервера', target: 'Демонстрационная установка', eventType: 'Проверка компонентов',
    result: { label: 'Частично выполнено', color: 'warning' },
    notice: 'Результат по одному узлу недоступен.',
    metadata: [{ id: 'targets', label: 'Проверено узлов', value: '2 из 3' }],
  },
};
