import { createContext, useContext, useSyncExternalStore } from 'react';
import { monitoringScenarios, type MonitoringScenario } from './resource-model';
const key='mts-link-on-prem-lab-monitoring-demo-v1';
export function createMonitoringStore() {
 let scenario:MonitoringScenario='normal';
 try { const saved=JSON.parse(localStorage.getItem(key)||'null'); if(saved?.version===1&&monitoringScenarios.includes(saved.scenario))scenario=saved.scenario; } catch { /* Optional storage. */ }
 const listeners=new Set<()=>void>();
 return {getSnapshot:()=>scenario,subscribe:(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener);};},
   setScenario(next:MonitoringScenario){if(!monitoringScenarios.includes(next)||next===scenario)return;scenario=next;try{localStorage.setItem(key,JSON.stringify({version:1,scenario}));}catch{/* In-memory scenario remains shared. */}listeners.forEach(listener=>listener());}};
}
export const MonitoringContext=createContext<ReturnType<typeof createMonitoringStore>|null>(null);
export function useMonitoringScenario(){const store=useContext(MonitoringContext);if(!store)throw new Error('LAB monitoring owner required');return useSyncExternalStore(store.subscribe,store.getSnapshot,store.getSnapshot);}
