import { useState } from 'react';
import type { StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { OrganizationJoiningSettings } from '../shared/organization/OrganizationJoiningSettings';
import { playgroundControls } from './examples/story-documentation';

export default { title: 'Organization/Joining Settings', component: OrganizationJoiningSettings, tags: ['autodocs'],
  ...playgroundControls('Organization-wide domain joining applies immediately. Password protection is unavailable pending an enrollment policy.', '<OrganizationJoiningSettings domainJoining={enabled} mailDomain={domain} onChange={save} />', { domainJoining: { control: 'boolean' }, mailDomain: { control: 'text' }, onChange: { control: false } }) };
type Story = StoryObj<typeof OrganizationJoiningSettings>;
export const Playground: Story = { args: { domainJoining: false, mailDomain: 'example.com', onChange: () => true }, render: args => {
  const [domainJoining, setDomainJoining] = useState(args.domainJoining);
  return <OrganizationJoiningSettings {...args} domainJoining={domainJoining} onChange={next => { setDomainJoining(next); return true; }} />;
} };

export const Interaction: Story = { ...Playground, tags: ['regression', '!autodocs'], play: async ({ canvas, userEvent }) => {
  const domain = canvas.getByRole('switch', { name: /почтовым доменом/ });
  await userEvent.click(domain);
  await expect(domain).toBeChecked();
  await expect(canvas.getByRole('switch', { name: /Защитить ссылку/ })).toBeDisabled();
  await expect(canvas.queryByRole('button', { name: 'Сохранить' })).not.toBeInTheDocument();
  await userEvent.click(domain);
  await expect(domain).not.toBeChecked();
} };
