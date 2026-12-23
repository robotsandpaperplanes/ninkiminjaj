import { useContext } from 'react';
import { brandingKey } from '../shared/branding/model';
import { LabSessionContext, labStorageKey } from './lab/session';
import BrandingPage from '../shared/branding/BrandingPage';
import Accounts, { type AccountScenario } from './Accounts';
import Security from './Security';
import Servers from './Servers';
import SMTP from './SMTP';
import ProductAdminBoundary from './ProductAdminBoundary';
import ProductAdministration from './ProductAdministration';
import { isProductSection, productPages, type Product } from './product-admin-model';
import { ModeVisibility } from '../app/ModeVisibility';
import { Box } from '@mui/material';
import MeetingsMedia from './MeetingsMedia';
import ChatsFeatures from './ChatsFeatures';
import MeetingsFeatures from './MeetingsFeatures';
import type { OnPremSection } from '../app/routes';
import Certificates from './Certificates';
import License from './License';
import LogsAndDiagnostics from './LogsAndDiagnostics';
import Network from './Network';
import SolutionManagement from './SolutionManagement';
import { FeatureVisible } from './shared';

type Props = {
  accountScenario: AccountScenario;
  onAddAccount: () => void;
  resourceId?: string;
  onCloseResource?: () => void;
  section: OnPremSection;
  active: boolean;
  notify: (message: string) => void;
  networkTab?: 'ip' | 'fqdn' | 'history';
  onNetworkTabChange?: (tab: 'ip' | 'fqdn' | 'history') => void;
};
export default function OnPremAdmin({ section, active, notify, networkTab, onNetworkTabChange, accountScenario, onAddAccount, resourceId, onCloseResource }: Props) {
  const labSession = useContext(LabSessionContext);
  // Stable mounts retain drafts and keep simulated operations alive across mode changes.
  return <>{(['branding', 'accounts', 'security', 'servers', 'smtp', 'certificates', 'license', 'network', 'solution', 'logs', 'meetings-media', 'meetings-settings', 'chats-settings'] as const).map(name => <FeatureVisible.Provider key={name} value={active && section === name}><ModeVisibility.Provider value={active && section === name}><Box hidden={!active || section !== name} sx={{ display: active && section === name ? 'block' : 'none' }}>{name === 'branding' ? <BrandingPage storageKey={labSession ? labStorageKey(brandingKey('on-prem')) : undefined} environment="on-prem" legacyLayout={!labSession} notify={notify} /> : name === 'accounts' ? <Accounts resourceId={section === 'accounts' ? resourceId : undefined} onCloseResource={onCloseResource} accountScenario={accountScenario} onAddAccount={onAddAccount} /> : name === 'security' ? <Security notify={notify} /> : name === 'servers' ? <Servers notify={notify} onNetworkOpen={() => onNetworkTabChange?.('fqdn')} /> : name === 'smtp' ? <SMTP notify={notify} /> : name === 'certificates' ? <Certificates notify={notify} /> : name === 'license' ? <License notify={notify} /> : name === 'network' ? <Network notify={notify} networkTab={networkTab} onNetworkTabChange={onNetworkTabChange} /> : name === 'solution' ? <SolutionManagement notify={notify} /> : name === 'logs' ? <LogsAndDiagnostics notify={notify} /> : name === 'meetings-media' ? <MeetingsMedia /> : name === 'chats-settings' ? <ChatsFeatures /> : <MeetingsFeatures />}</Box></ModeVisibility.Provider></FeatureVisible.Provider>)}{(['boards', 'mail', 'calendar', 'drive', 'documents'] as Product[]).map(product => {
    const visible = active && isProductSection(section) && productPages[section].product === product;
    return <FeatureVisible.Provider key={product} value={visible}><ModeVisibility.Provider value={visible}><Box hidden={!visible} sx={{ display: visible ? 'block' : 'none' }}><ProductAdminBoundary><ProductAdministration product={product} section={section} resourceId={visible ? resourceId : undefined} onCloseResource={onCloseResource} /></ProductAdminBoundary></Box></ModeVisibility.Provider></FeatureVisible.Provider>;
  })}</>;
}
