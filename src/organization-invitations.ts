import { organizationInvitationUrl } from './organization-model';

export const ORGANIZATION_INVITATIONS_STORAGE = 'mts-link-admin-organization-invitations-v1';
export type OrganizationInvitationLink = {
  id: string;
  name: string;
  token: string;
  createdAt: string | null;
  createdBy?: string;
  expiresAt: string | null;
  maxUses: number | null;
  usedCount: number;
  status: 'active' | 'revoked';
};
export type InvitationCollection = { version: 1; primaryId: string | null; links: OrganizationInvitationLink[] };
export type InvitationFormValues = { name: string; days: number | null; maxUses: number | null };
export type InvitationStatus = 'active' | 'expired' | 'exhausted' | 'revoked';

export function invitationStatus(link: OrganizationInvitationLink, now = Date.now()): InvitationStatus {
  if (link.status === 'revoked') return 'revoked';
  if (link.expiresAt !== null && Date.parse(link.expiresAt) <= now) return 'expired';
  if (link.maxUses !== null && link.usedCount >= link.maxUses) return 'exhausted';
  return 'active';
}

export function initialInvitationCollection(token: string): InvitationCollection {
  return { version: 1, primaryId: 'legacy-primary', links: [{ id: 'legacy-primary', name: 'Основная ссылка', token,
    createdAt: null, expiresAt: null, maxUses: null, usedCount: 0, status: 'active' }] };
}

function validDate(value: unknown): value is string | null {
  return value === null || (typeof value === 'string' && Number.isFinite(Date.parse(value)));
}
function validLink(value: unknown): value is OrganizationInvitationLink {
  if (!value || typeof value !== 'object') return false;
  const link = value as OrganizationInvitationLink;
  return typeof link.id === 'string' && !!link.id && typeof link.name === 'string' && !!link.name.trim()
    && typeof link.token === 'string' && /^demo-[a-z0-9-]+$/i.test(link.token)
    && validDate(link.createdAt) && validDate(link.expiresAt)
    && (link.createdBy === undefined || typeof link.createdBy === 'string')
    && (link.maxUses === null || (Number.isSafeInteger(link.maxUses) && link.maxUses > 0))
    && Number.isSafeInteger(link.usedCount) && link.usedCount >= 0
    && (link.status === 'active' || link.status === 'revoked');
}
export function loadInvitationCollection(token: string): InvitationCollection {
  try {
    const stored = JSON.parse(localStorage.getItem(ORGANIZATION_INVITATIONS_STORAGE) ?? 'null');
    if (stored?.version === 1 && Array.isArray(stored.links) && (stored.primaryId === null || typeof stored.primaryId === 'string')) {
      const links: OrganizationInvitationLink[] = [];
      for (const link of stored.links) {
        if (validLink(link) && !links.some(item => item.id === link.id || item.token === link.token)) links.push(link);
      }
      // Preserve valid history even when an individual stored record is malformed.
      if (links.length) return { version: 1, primaryId: links.some(link => link.id === stored.primaryId) ? stored.primaryId : null, links };
    }
  } catch { /* Fall back to the existing synthetic invitation. */ }
  return initialInvitationCollection(token);
}

export function createInvitation(values: InvitationFormValues, now = Date.now()): OrganizationInvitationLink {
  if (!values.name.trim() || ![1, 7, 30, null].includes(values.days) || ![1, 10, 50, null].includes(values.maxUses)) throw new Error('Invalid invitation values');
  const id = crypto.randomUUID();
  return { id, name: values.name.trim(), token: 'demo-organization-' + crypto.randomUUID(),
    createdAt: new Date(now).toISOString(), expiresAt: values.days === null ? null : new Date(now + values.days * 86_400_000).toISOString(),
    maxUses: values.maxUses, usedCount: 0, status: 'active' };
}

export async function copyInvitation(link: OrganizationInvitationLink) {
  if (invitationStatus(link) !== 'active') throw new Error('Inactive invitation');
  await navigator.clipboard.writeText(organizationInvitationUrl(link.token));
}
