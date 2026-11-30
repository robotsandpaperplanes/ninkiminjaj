import { createContext, useContext, type Dispatch, type SetStateAction } from 'react';
import type { EmployeeLifecyclePolicy } from '../employee-lifecycle-model';

export const EmployeeLifecyclePolicyContext = createContext<{
  policy: EmployeeLifecyclePolicy;
  setPolicy: Dispatch<SetStateAction<EmployeeLifecyclePolicy>>;
} | null>(null);

export function useEmployeeLifecyclePolicy() {
  const context = useContext(EmployeeLifecyclePolicyContext);
  if (!context) throw new Error('The Cloud employee lifecycle policy provider is missing');
  return context;
}
