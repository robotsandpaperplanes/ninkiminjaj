import { useState } from 'react';
import type { StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { OrganizationLogoSettings } from '../shared/organization/OrganizationLogoSettings';
import { playgroundControls } from './examples/story-documentation';

export default { title: 'Organization/Logo Settings', component: OrganizationLogoSettings, tags: ['autodocs'],
  ...playgroundControls('One organization logo, previewed on both backgrounds. The host persists changes immediately.', '<OrganizationLogoSettings value={logo} onChange={save} />', { value: { control: 'object' }, legacyName: { control: 'text' }, onChange: { control: false } }) };
type Story = StoryObj<typeof OrganizationLogoSettings>;
export const Playground: Story = { args: { value: null, onChange: () => true }, render: args => {
  const [value, setValue] = useState(args.value);
  return <OrganizationLogoSettings {...args} value={value} onChange={next => { setValue(next); return true; }} />;
} };

export const Interaction: Story = { ...Playground, tags: ['regression', '!autodocs'], play: async ({ canvas, userEvent }) => {
  const file = new File(['<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20" fill="blue"/></svg>'], 'demo.svg', { type: 'image/svg+xml' });
  await userEvent.upload(canvas.getByLabelText('Логотип'), file);
  await expect(await canvas.findByAltText('Логотип — светлый фон')).toBeVisible();
  await expect(canvas.getByAltText('Логотип — тёмный фон')).toBeVisible();
  await expect(canvas.getByAltText('Логотип — светлый фон')).toHaveAttribute('src', canvas.getByAltText('Логотип — тёмный фон').getAttribute('src'));
  await expect(canvas.queryByRole('button', { name: 'Сохранить' })).not.toBeInTheDocument();
  await userEvent.click(canvas.getByRole('button', { name: 'Удалить' }));
  await expect(canvas.queryByAltText('Логотип — светлый фон')).not.toBeInTheDocument();
} };
