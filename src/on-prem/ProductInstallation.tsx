import { createContext, useContext, type ReactNode } from 'react';
import { LabSessionContext, type LabSession } from './lab/session';
import { useStoredState } from './shared';
import type { InstallationScenario } from './product-admin-model';
type InstallationValue = { scenario: InstallationScenario; setScenario: (scenario: InstallationScenario) => void };
const InstallationVariants = createContext<{ standard: InstallationValue; lab: InstallationValue } | null>(null);
const Installation = createContext<{ scenario: InstallationScenario; setScenario: (scenario: InstallationScenario) => void }>({ scenario: 'full', setScenario: () => {} });
export function ProductInstallation({ children, lab = false, labSession }: { children: ReactNode; lab?: boolean; labSession?: LabSession }) {
  const [state, setState] = useStoredState<{ version: number; scenario: InstallationScenario }>('mts-link-on-prem-product-installation-v1', () => ({ version: 1, scenario: 'full' }), value => ({ version: 1, scenario: ['full', 'reduced', 'mail-outage', 'storage-outage'].includes(value.scenario) ? value.scenario : 'full' }));
  const standard = { scenario: state.scenario, setScenario: (scenario: InstallationScenario) => setState({ version: 1, scenario }) };
  return labSession ? <LabSessionContext.Provider value={labSession}><LabInstallation lab={lab} standard={standard}>{children}</LabInstallation></LabSessionContext.Provider> : <Installation.Provider value={standard}>{children}</Installation.Provider>;
}
export const useProductInstallation = () => useContext(Installation);

function LabInstallation({ children, lab, standard }: { children: ReactNode; lab: boolean; standard: { scenario: InstallationScenario; setScenario: (scenario: InstallationScenario) => void } }) {
  const [state, setState] = useStoredState<{ version: number; scenario: InstallationScenario }>('mts-link-on-prem-product-installation-v1', () => ({ version: 1, scenario: 'full' }), value => ({ version: 1, scenario: ['full', 'reduced', 'mail-outage', 'storage-outage'].includes(value.scenario) ? value.scenario : 'full' }));
  const experimental = { scenario: state.scenario, setScenario: (scenario: InstallationScenario) => setState({ version: 1, scenario }) };
  return <LabSessionContext.Provider value={null}><InstallationVariants.Provider value={{ standard, lab: experimental }}><Installation.Provider value={lab ? experimental : standard}>{children}</Installation.Provider></InstallationVariants.Provider></LabSessionContext.Provider>;
}

export function ProductInstallationVariant({ lab, children }: { lab: boolean; children: ReactNode }) {
  const variants = useContext(InstallationVariants);
  return variants ? <Installation.Provider value={lab ? variants.lab : variants.standard}>{children}</Installation.Provider> : <>{children}</>;
}
