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
  ...exampleControls("A controlled step dialog for validation, progress, and results. The active heading receives focus as steps change. The dialog is fullscreen on phones. Cloud uses a synchronization rule, On-Prem a license, and LAB a certificate with partial success. Host code handles validation and retry.", {
    cloud: 'Облачное · синхронизация', license: 'Серверное · лицензия', certificate: 'LAB · сертификат', invalid: 'Ошибка проверки',
  }, { title: { control: 'text' }, caption: { control: 'text' }, initiallyOpen: { control: 'boolean' } }, `import { AdminWorkflowDialog } from './admin-ui';

<AdminWorkflowDialog open={open} title="Замена лицензии" steps={steps}
  activeStep={stepId} status={status} primaryAction={next} dismissAction={dismiss}>
  {stepContent}
</AdminWorkflowDialog>`),
  render: (args: ComponentProps<typeof WorkflowExample>) => <WorkflowExample key={args.variant + String(args.initiallyOpen)} {...args} />,
};
type Story = StoryObj<ComponentProps<typeof WorkflowExample>>;

export const Playground: Story = { args: { variant: 'cloud', initiallyOpen: false } };
export const CloudPreset: Story = { name: 'Cloud', args: { variant: 'cloud' } };
export const ServerPreset: Story = { name: 'On-Prem', args: { variant: 'license' } };
export const LabPreset: Story = { name: 'On-Prem LAB', args: { variant: 'certificate' } };

export const CloudRule: Story = {
  tags: ['regression', '!autodocs'],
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
  tags: ['regression', '!autodocs'],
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
  tags: ['regression', '!autodocs'],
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
  tags: ['regression', '!autodocs'],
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
