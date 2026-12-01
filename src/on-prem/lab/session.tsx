import { createContext, useContext, useSyncExternalStore } from 'react';

// A read-only view of the actual feature owners, including in-memory changes when storage fails.
export type FeatureSnapshots = Readonly<Record<string, unknown>>;
export function labStorageKey(key: string) {
  return key.replace('mts-link-on-prem-', 'mts-link-on-prem-lab-');
}
export function createLabSession() {
  let snapshot: FeatureSnapshots = {};
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    publish(key: string, value: unknown) {
      if (snapshot[key] === value) return;
      snapshot = { ...snapshot, [key]: value };
      listeners.forEach(listener => listener());
    },
  };
}
export type LabSession = ReturnType<typeof createLabSession>;
export const LabSessionContext = createContext<LabSession | null>(null);
export function useLabSnapshots() {
  const session = useContext(LabSessionContext);
  if (!session) throw new Error('Overview requires a LAB session');
  return useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
}
export type OperationRequest = { section: 'solution' | 'network' | 'license' | 'certificates'; id: string; token: number; serviceAction?: { id: string; action: 'on' | 'off' | 'restart' }; consume?: () => void };
export const OverviewOperationContext = createContext<OperationRequest | null>(null);
