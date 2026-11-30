import type { RemainingCloudSection } from '../app/routes';
import BrandingPage from '../shared/branding/BrandingPage';
import AnalyticsPage from './AnalyticsPage';
import CourseCertificatePage from './CourseCertificatePage';
import DevicesPage from './DevicesPage';
import EndpointPage from './EndpointPage';
import IntegrationsPage from './IntegrationsPage';
import PaidEventsPage from './PaidEventsPage';
import { Box } from '@mui/material';
import { ModeVisibility } from '../app/ModeVisibility';
import { useContext } from 'react';

export default function RemainingCloudPages({ section, notify }: { section: RemainingCloudSection; notify: (message: string) => void }) {
  const visible = useContext(ModeVisibility);
  return <>{(['branding', 'analytics', 'certificate', 'devices', 'siem', 'dlp', 'integrations', 'paid-events'] as const).map(name => <ModeVisibility.Provider key={name} value={visible && section === name}><Box hidden={section !== name} sx={{ display: section === name ? 'block' : 'none' }}>{name === 'branding' ? <BrandingPage environment="cloud" notify={notify} /> : name === 'analytics' ? <AnalyticsPage notify={notify} /> : name === 'certificate' ? <CourseCertificatePage notify={notify} /> : name === 'devices' ? <DevicesPage notify={notify} /> : name === 'siem' || name === 'dlp' ? <EndpointPage kind={name} notify={notify} /> : name === 'integrations' ? <IntegrationsPage /> : <PaidEventsPage />}</Box></ModeVisibility.Provider>)}</>;
}
