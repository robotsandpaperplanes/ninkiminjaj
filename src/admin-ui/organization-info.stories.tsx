import { useState } from 'react';
import type { StoryObj } from '@storybook/react-vite';
import { expect, screen, within } from 'storybook/test';
import { OrganizationInfoCard } from '../shared/organization/OrganizationInfoCard';
import { playgroundControls } from './examples/story-documentation';

export default { title: 'Organization/Information', component: OrganizationInfoCard, tags: ['autodocs'],
  ...playgroundControls('Read-only organization fields with focused name editing and immutable page details.', '<OrganizationInfoCard name={name} slug={slug} onSave={save} />', { name: { control: 'text' }, slug: { control: 'text' }, onSave: { control: false } }) };
type Story = StoryObj<typeof OrganizationInfoCard>;
export const Playground: Story = { args: { name: 'Демоорганизация', slug: 'example-demo', onSave: () => true }, render: args => {
  const [name, setName] = useState(args.name);
  return <OrganizationInfoCard {...args} name={name} onSave={value => { setName(value); return true; }} />;
} };

export const Interaction: Story = { ...Playground, tags: ['regression', '!autodocs'], play: async ({ canvas, userEvent }) => {
  await userEvent.click(await canvas.findByRole('button', { name: /Название организации/ }));
  let dialog = within(await screen.findByRole('dialog'));
  await userEvent.clear(dialog.getByRole('textbox'));
  await userEvent.type(dialog.getByRole('textbox'), 'Новая организация');
  await userEvent.click(dialog.getByRole('button', { name: 'Отмена' }));
  await expect(canvas.getByText('Демоорганизация')).toBeVisible();
  await userEvent.click(await canvas.findByRole('button', { name: /Название организации/ }));
  dialog = within(await screen.findByRole('dialog'));
  await userEvent.clear(dialog.getByRole('textbox'));
  await userEvent.type(dialog.getByRole('textbox'), 'Новая организация');
  await userEvent.click(dialog.getByRole('button', { name: 'Сохранить' }));
  await expect(canvas.getByText('Новая организация')).toBeVisible();
} };
