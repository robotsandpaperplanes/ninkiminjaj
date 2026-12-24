import { useEffect, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { Alert, AlertTitle, Button, Stack } from '@mui/material';
import { writeWorkingCopy } from './shared/admin-ui';
import { FilesWidget } from './OrganizationOverview';
import { ORGANIZATION_STORAGE, organizationMailDomain, type OrganizationState } from './organization-model';
import { createInvitation, copyInvitation, invitationStatus, loadInvitationCollection, ORGANIZATION_INVITATIONS_STORAGE, type InvitationCollection } from './organization-invitations';
import { loadOrganizationLogo, ORGANIZATION_LOGOS_STORAGE } from './organization-logos';
import { OrganizationInfoCard } from './shared/organization/OrganizationInfoCard';
import { OrganizationLogoSettings } from './shared/organization/OrganizationLogoSettings';
import { InvitationLinksWidget } from './shared/organization/InvitationLinks';
import { OrganizationJoiningSettings } from './shared/organization/OrganizationJoiningSettings';
import type { GroupDefaultsTab } from './app/routes';

export default function OrganizationTargetOverview({ state, setState, notify, leaveRef, onOpenGroupDefaults }: {
  state: OrganizationState; setState: Dispatch<SetStateAction<OrganizationState>>; notify: (message: string) => void;
  leaveRef: RefObject<((after?: () => void) => void) | null>; onOpenGroupDefaults: (tab: GroupDefaultsTab) => void;
}) {
  const [collection, setCollection] = useState(() => loadInvitationCollection(state.overview.invitation.token));
  const [logo, setLogo] = useState(loadOrganizationLogo);
  const [infoDirty, setInfoDirty] = useState(false);
  const [invitationDirty, setInvitationDirty] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const dirty = infoDirty || invitationDirty;
  useEffect(() => {
    if (!writeWorkingCopy(ORGANIZATION_INVITATIONS_STORAGE, collection)) notify('Не удалось сохранить ссылки-приглашения.');
    // Capture the migrated legacy token at the first entry into 2B.
    // Subsequent mutations are persisted before updating the display.
  }, []);
  useEffect(() => {
    if (!dirty) { setBlocked(false); return; }
    const guard = () => { setBlocked(true); };
    leaveRef.current = guard;
    return () => { if (leaveRef.current === guard) leaveRef.current = null; };
  }, [dirty, leaveRef]);
  function commitOverview(patch: Partial<OrganizationState['overview']>) {
    const next = { ...state, overview: { ...state.overview, ...patch } };
    if (!writeWorkingCopy(ORGANIZATION_STORAGE, next)) return false;
    setState(next); return true;
  }
  function commitLinks(next: InvitationCollection) {
    if (!writeWorkingCopy(ORGANIZATION_INVITATIONS_STORAGE, next)) return false;
    setCollection(next); return true;
  }
  return <Stack spacing={3} sx={{ maxWidth: 652, minWidth: 0 }}>
      <Alert severity="info" sx={{ bgcolor: 'action.hover', color: 'text.primary' }}>
        <AlertTitle>Настройки по умолчанию теперь управляются через группы</AlertTitle>
        Права, настройки и доступ к продуктам для сотрудников организации можно задавать в системной группе @everyone.
        <Stack direction="row" flexWrap="wrap" gap={.5} sx={{ mt: 1, ml: -.75 }}>
          <Button size="small" onClick={() => onOpenGroupDefaults('products')}>Управление продуктами</Button>
          <Button size="small" onClick={() => onOpenGroupDefaults('permissions')}>Права по умолчанию</Button>
          <Button size="small" onClick={() => onOpenGroupDefaults('settings')}>Настройки по умолчанию</Button>
        </Stack>
      </Alert>
      {blocked && <Alert severity="warning">Сохраните или отмените изменения, чтобы продолжить.</Alert>}
      <OrganizationInfoCard name={state.overview.name} slug={state.slug} onDirty={setInfoDirty} onSave={name => {
        if (!commitOverview({ name })) return false;
        notify('Изменения сохранены'); return true;
      }} />
      <OrganizationLogoSettings value={logo} legacyName={state.overview.logoReference} onChange={next => {
        if (!writeWorkingCopy(ORGANIZATION_LOGOS_STORAGE, { primary: next })) return false;
        setLogo(next); notify('Изменения сохранены'); return true;
      }} />
      <InvitationLinksWidget collection={collection} onDirty={setInvitationDirty} onCreate={values => {
        try {
          const link = createInvitation(values);
          const hasPrimary = collection.links.some(item => item.id === collection.primaryId && invitationStatus(item) === 'active');
          return commitLinks({ ...collection, primaryId: hasPrimary ? collection.primaryId : link.id, links: [link, ...collection.links] });
        } catch { return false; }
      }} onRename={(id, name) => commitLinks({ ...collection, links: collection.links.map(link => link.id === id ? { ...link, name } : link) })}
        onRevoke={id => commitLinks({ ...collection, links: collection.links.map(link => link.id === id ? { ...link, status: 'revoked' } : link) })}
        onCopy={link => { void copyInvitation(link).then(() => notify('Демонстрационная ссылка скопирована'), () => notify('Не удалось скопировать ссылку')); }} />
      <OrganizationJoiningSettings domainJoining={state.overview.domainJoining} mailDomain={organizationMailDomain} onChange={domainJoining => {
        if (!commitOverview({ domainJoining })) return false;
        notify('Изменения сохранены'); return true;
      }} />
      <FilesWidget storage={state.storage} />
    </Stack>;
}
