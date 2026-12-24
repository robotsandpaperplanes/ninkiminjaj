import { useState } from 'react';
import type { StoryObj } from '@storybook/react-vite';
import { expect, screen, within } from 'storybook/test';
import { InvitationLinksWidget } from '../shared/organization/InvitationLinks';
import { createInvitation, initialInvitationCollection } from '../organization-invitations';
import { playgroundControls } from './examples/story-documentation';

const now = Date.parse('2026-12-01T12:00:00Z');
const seed = initialInvitationCollection('demo-storybook-invite');
export default { title: 'Organization/Invitation Links', component: InvitationLinksWidget, tags: ['autodocs'],
  ...playgroundControls('Invitation summary and management drawer with active and historical links. The host owns the collection and persistence.', '<InvitationLinksWidget collection={links} onCreate={create} onRename={rename} onRevoke={revoke} onCopy={copy} />', { collection: { control: 'object' }, now: { control: 'number' }, onCopy: { control: false }, onCreate: { control: false }, onRename: { control: false }, onRevoke: { control: false } }) };
type Story = StoryObj<typeof InvitationLinksWidget>;
export const Playground: Story = { args: { collection: seed, now, onCreate: () => true, onRename: () => true, onRevoke: () => true, onCopy: () => {} }, render: args => {
  const [collection, setCollection] = useState(args.collection);
  return <InvitationLinksWidget {...args} collection={collection}
    onCreate={values => { setCollection(previous => ({ ...previous, links: [createInvitation(values, now), ...previous.links] })); return true; }}
    onRename={(id, name) => { setCollection(previous => ({ ...previous, links: previous.links.map(link => link.id === id ? { ...link, name } : link) })); return true; }}
    onRevoke={id => { setCollection(previous => ({ ...previous, links: previous.links.map(link => link.id === id ? { ...link, status: 'revoked' } : link) })); return true; }} />;
} };

export const Interaction: Story = { ...Playground, tags: ['regression', '!autodocs'], play: async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole('button', { name: 'Управлять ссылками' }));
  const drawer = within(await screen.findByRole('dialog', { name: 'Управление ссылками' }));
  await userEvent.click(drawer.getByRole('button', { name: 'Создать ссылку' }));
  await userEvent.type(drawer.getByRole('textbox', { name: 'Название ссылки' }), 'Новая ссылка');
  await userEvent.click(drawer.getByRole('button', { name: 'Создать ссылку' }));
  await expect(drawer.getByText('Новая ссылка')).toBeVisible();
  await userEvent.click(drawer.getByRole('button', { name: 'Действия: Новая ссылка' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Отозвать' }));
  await userEvent.click(await drawer.findByRole('button', { name: 'Отозвать ссылку' }));
  await userEvent.click(drawer.getByRole('tab', { name: 'История' }));
  await expect(drawer.getByText('Отозвана')).toBeVisible();
  await userEvent.click(drawer.getAllByRole('button', { name: 'Закрыть' })[0]);
} };
