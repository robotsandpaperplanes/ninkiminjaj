import { createContext, useContext, type ReactNode } from 'react';
import { useStoredState } from './shared';
import type { InstallationScenario } from './product-admin-model';
const Installation = createContext<{ scenario: InstallationScenario; setScenario: (scenario: InstallationScenario) => void }>({ scenario: 'full', setScenario: () => {} });
export function ProductInstallation({ children }: { children: ReactNode }) {
  const [state, setState] = useStoredState<{ version: number; scenario: InstallationScenario }>('mts-link-on-prem-product-installation-v1', () => ({ version: 1, scenario: 'full' }), value => ({ version: 1, scenario: ['full', 'reduced', 'mail-outage', 'storage-outage'].includes(value.scenario) ? value.scenario : 'full' }));
  return <Installation.Provider value={{ scenario: state.scenario, setScenario: scenario => setState({ version: 1, scenario }) }}>{children}</Installation.Provider>;
}
export const useProductInstallation = () => useContext(Installation);
