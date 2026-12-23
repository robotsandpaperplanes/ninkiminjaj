import type { ComponentProps } from 'react';
import type { StoryObj } from '@storybook/react-vite';
import { expect, screen, waitFor, within } from 'storybook/test';
import { WorkflowExample } from './examples/workflow-example';
import { exampleControls } from './examples/story-documentation';
import { AdminWorkflowDialog } from './index';

export default {
  title: 'Overlays/Workflow Dialog',
  component: AdminWorkflowDialog,
  tags: ['autodocs'],
  ...exampleControls('Controlled step dialog for validation, progress and operation results.', {
    cloud: 'Облачное · синхронизация', license: 'Серверное · лицензия', certificate: 'LAB · сертификат', invalid: 'Ошибка проверки',
  }),
  render: (args: ComponentProps<typeof WorkflowExample>) => <WorkflowExample key={args.variant } {...args} />,
};
type Story = StoryObj<ComponentProps<typeof WorkflowExample>>;

export const CloudRule: Story = {
  name: 'Облачное · правило синхронизации', args: { variant: 'cloud' },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Открыть мастер' });
    await userEvent.click(trigger);
    const dialog = within(await screen.findByRole('dialog', { name: 'Новое правило синхронизации' }));
    await expect(dialog.getByRole('button', { name: 'Проверить и подтвердить' })).toBeDisabled();
    await userEvent.type(dialog.getByRole('textbox', { name: 'Название правила' }), 'Сотрудники отдела');
    await userEvent.click(dialog.getByRole('button', { name: 'Проверить и подтвердить' }));
    await expect(dialog.getByRole('heading', { name: 'Проверка изменений' })).toHaveFocus();
    await expect(dialog.getByRole('table')).toHaveTextContent('Сотрудники отдела');
    await userEvent.click(dialog.getByRole('button', { name: 'Назад' }));
    await expect(dialog.getByRole('textbox')).toHaveValue('Сотрудники отдела');
    await userEvent.click(dialog.getByRole('button', { name: 'Проверить и подтвердить' }));
    await userEvent.click(dialog.getByRole('button', { name: 'Применить' }));
    await expect(dialog.getByRole('progressbar', { name: 'Применяем изменения' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(await canvas.findByRole('button', { name: /Посмотреть (ход выполнения|результат)/ }));
    const reopened = within(await screen.findByRole('dialog', { name: 'Новое правило синхронизации' }));
    await expect(await reopened.findByText('Демонстрационная операция завершена.', {}, { timeout: 5000 })).toBeVisible();
  },
};

export const ServerLicense: Story = {
  name: 'Серверное · замена лицензии', args: { variant: 'license' }, globals: { theme: 'light' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Открыть мастер' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Замена лицензии' }));
    await userEvent.click(dialog.getByRole('button', { name: 'Использовать демо-файл' }));
    await userEvent.click(dialog.getByRole('button', { name: 'Проверить лицензию' }));
    await expect(dialog.getByRole('button', { name: 'Сравнить изменения' })).toBeDisabled();
    await userEvent.keyboard('{Escape}');
    await expect(dialog.getByRole('heading', { name: /^Проверка$/ })).toBeVisible();
    await dialog.findByText('Проверки пройдены.');
    await userEvent.click(dialog.getByRole('button', { name: 'Сравнить изменения' }));
    await userEvent.click(dialog.getByRole('button', { name: 'К подтверждению' }));
    await expect(dialog.getByRole('button', { name: 'Применить' })).toBeDisabled();
    await userEvent.click(dialog.getByRole('checkbox'));
    await expect(dialog.getByRole('button', { name: 'Применить' })).toBeEnabled();
  },
};

export const LabCertificate: Story = {
  name: 'Серверное (LAB) · частичный результат и повтор', args: { variant: 'certificate' },
  globals: { viewport: { value: 'phone', isRotated: false } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Открыть мастер' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Замена сертификата' }));
    await userEvent.click(dialog.getByRole('button', { name: 'Использовать демо-комплект' }));
    await userEvent.click(dialog.getByRole('button', { name: 'Проверить комплект' }));
    await dialog.findByText('Проверки пройдены.');
    await userEvent.click(dialog.getByRole('button', { name: 'Сравнить изменения' }));
    await userEvent.click(dialog.getByRole('button', { name: 'К подтверждению' }));
    await userEvent.click(dialog.getByRole('checkbox'));
    await userEvent.click(dialog.getByRole('button', { name: 'Применить' }));
    await expect(dialog.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
    await expect(await dialog.findByText('Изменения применены частично', {}, { timeout: 5000 })).toBeVisible();
    await expect(dialog.getByText('Не применено', { exact: true })).toBeVisible();
    await userEvent.click(dialog.getByRole('button', { name: 'Повторить для узла с ошибкой' }));
    await expect(await dialog.findByText('Изменения применены', { exact: true }, { timeout: 5000 })).toBeVisible();
    await expect(dialog.queryByText('Не применено', { exact: true })).not.toBeInTheDocument();
  },
};

export const ValidationError: Story = {
  name: 'Ошибка проверки и исправление', args: { variant: 'invalid' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Открыть мастер' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Замена лицензии' }));
    await userEvent.click(dialog.getByRole('button', { name: 'Использовать демо-файл' }));
    await userEvent.click(dialog.getByRole('button', { name: 'Проверить лицензию' }));
    await expect(await dialog.findByRole('alert')).toHaveTextContent('Не удалось прочитать демонстрационный файл');
    await expect(dialog.getByRole('button', { name: 'Сравнить изменения' })).toBeDisabled();
    await userEvent.click(dialog.getByRole('button', { name: 'Назад' }));
    await userEvent.click(dialog.getByRole('button', { name: 'Выбрать другой демо-файл' }));
    await userEvent.click(dialog.getByRole('button', { name: 'Проверить лицензию' }));
    await waitFor(() => expect(dialog.getByRole('button', { name: 'Сравнить изменения' })).toBeEnabled());
  },
};
