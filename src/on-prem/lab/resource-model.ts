import type { Inventory, ServiceState } from '../solution-model';
import type { OnPremSection } from '../../app/routes';
export type MonitoringScenario = 'normal' | 'hotspot' | 'incomplete' | 'capacity-limit';
export const monitoringScenarios: MonitoringScenario[] = ['normal', 'hotspot', 'incomplete', 'capacity-limit'];
export const sampleObservedAt = '2026-11-30T12:00:00+03:00';
// Illustrative LAB assumptions, not production alert policy. Samples are fixed, not polled.
export const labThresholds = { warning: 80, critical: 95 };
export type Risk = 'success' | 'warning' | 'error' | 'default';
export function utilizationRisk(percent: number | null): Risk {
  return percent === null ? 'default' : percent >= labThresholds.critical ? 'error' : percent >= labThresholds.warning ? 'warning' : 'success';
}
export function capacityRisk(used: number | null, limit: number | null): Risk {
  return used === null || limit === null || limit <= 0 ? 'default' : used >= limit ? 'error' : used / limit * 100 >= labThresholds.warning ? 'warning' : 'success';
}
export type ResourceValue = { used: number; allocated: number; percent: number };
export function aggregateResource(values: { used: number; allocated: number }[]): ResourceValue | null {
  const valid = values.filter(value => Number.isFinite(value.used) && Number.isFinite(value.allocated) && value.used >= 0 && value.allocated > 0);
  if (!valid.length) return null;
  const used = valid.reduce((sum,value) => sum + value.used, 0);
  const allocated = valid.reduce((sum,value) => sum + value.allocated, 0);
  return { used, allocated, percent: used / allocated * 100 };
}
const allocations: Record<string, { cpu: number; ram: number; utilization: number }> = {
 'all-in-one-01': { cpu: 16, ram: 64, utilization: 42 },
 'infra-01': { cpu: 8, ram: 32, utilization: 24 },
 'database-01': { cpu: 8, ram: 32, utilization: 24 },
 'broker-01': { cpu: 4, ram: 16, utilization: 30 },
 'storage-01': { cpu: 4, ram: 16, utilization: 20 },
 'web-01': { cpu: 4, ram: 16, utilization: 35 },
 'media-01': { cpu: 8, ram: 32, utilization: 45 },
 'gateway-01': { cpu: 4, ram: 16, utilization: 30 },
 'gateway-02': { cpu: 4, ram: 16, utilization: 25 },
 'boards-01': { cpu: 2, ram: 8, utilization: 30 },
 'monitor-01': { cpu: 2, ram: 8, utilization: 20 },
 'disk-01': { cpu: 4, ram: 16, utilization: 25 },
 'mail-01': { cpu: 4, ram: 16, utilization: 30 },
 'wrc-01': { cpu: 2, ram: 8, utilization: 25 },
};
export type ResourceRow = {
 id: string; name: string; scope: string; host: string; cpu: ResourceValue | null; ram: ResourceValue | null;
 storage: ResourceValue | null; severity: Risk; serviceIds: string[]; state: string;
};
export type ResourceIssue = { id: string; text: string; severity: Risk; section: OnPremSection; source: string; observedAt: string | null; serviceId?: string; operationId?: string };
export function operationalModel(inventory: Inventory | undefined, states: Record<string,ServiceState> | undefined,
 licenses: { id: string; name: string; limit: number }[], scenario: MonitoringScenario) {
 const nodes = inventory?.nodes ?? [];
 const services = inventory?.services ?? [];
 // Only nodes in the current inventory are represented; unavailable nodes have no illustrative sample.
 const servers: ResourceRow[] = nodes.map((node,index) => {
   const allocation = allocations[node.id];
   const missing = !node.available || !allocation || scenario === 'incomplete' && index === nodes.length - 1;
   const hot = scenario === 'hotspot' && (node.id === 'media-01' || node.id === 'all-in-one-01');
   const percent = hot ? 97 : allocation?.utilization ?? 0;
   const cpu = missing ? null : aggregateResource([{used:allocation.cpu * percent / 100,allocated:allocation.cpu}]);
   const ram = missing ? null : aggregateResource([{used:allocation.ram * (hot ? .92 : .55),allocated:allocation.ram}]);
   return {id:node.id,name:node.name,scope:'Виртуальная машина',host:node.id,cpu,ram,storage:null,
     severity:utilizationRisk(cpu ? Math.max(cpu.percent,ram!.percent) : null),
     serviceIds:services.filter(service=>service.node===node.id).map(service=>service.id),state:node.available?'Доступна в модели':'Недоступна в модели'};
 });
 // One unique illustrative shared pool. Never sum this per VM or per product.
 const pools = nodes.length ? [{id:'lab-shared-pool',name:'Общий пул LAB',used:scenario==='hotspot'?1900:1200,allocated:2000}] : [];
 const serviceRows: ResourceRow[] = services.map(service => {
   const server = servers.find(node=>node.id===service.node)!;
   const siblings = services.filter(other=>other.node===service.node);
   // Explicit illustrative equal attribution within a guest, not measured container telemetry.
   const share = (value:ResourceValue|null) => value ? {...value,used:value.used/siblings.length,allocated:value.allocated/siblings.length} : null;
   return {id:service.id,name:service.name,scope:service.owners.length===1?service.owners[0]:'Общие зависимости',host:service.node,
     cpu:share(server.cpu),ram:share(server.ram),storage:null,severity:server.severity,serviceIds:[service.id],
     state:states?.[service.id]==='on'?'Запущен':states?.[service.id]==='off'?'Остановлен':'Не подтверждено'};
 });
 const groupIds = [...new Set(services.map(service=>service.owners.length===1?service.owners[0]:'shared'))];
 const products: ResourceRow[] = groupIds.map(id=>{
   const rows=serviceRows.filter(row=>id==='shared'?row.scope==='Общие зависимости':row.scope===id);
   const complete=rows.every(row=>row.cpu&&row.ram);
   return {id,name:id==='shared'?'Общие сервисы':inventory?.products.find(product=>product.id===id)?.name??id,
     scope:'Распределение ресурсов гостевых ВМ',host:[...new Set(rows.map(row=>row.host))].join(', '),
     cpu:complete?aggregateResource(rows.flatMap(row=>row.cpu?[row.cpu]:[])):null,
     ram:complete?aggregateResource(rows.flatMap(row=>row.ram?[row.ram]:[])):null,storage:null,
     severity:rows.some(row=>row.severity==='error')?'error':rows.some(row=>row.severity==='warning')?'warning':complete?'success':'default',
     serviceIds:rows.map(row=>row.id),state:complete?'Иллюстративные данные':'Неполные данные'};
 });
 const observed=servers.filter(server=>server.cpu&&server.ram);
 const cpu=aggregateResource(observed.flatMap(row=>row.cpu?[row.cpu]:[]));
 const ram=aggregateResource(observed.flatMap(row=>row.ram?[row.ram]:[]));
 const storage=aggregateResource(pools);
 const capacity=licenses.map(license=>{
   const samples:Record<string,number>={meet:380,chat:420,platform:400,boards:175};
   const used=scenario==='incomplete'?null:scenario==='capacity-limit'&&license.id==='meet'?license.limit:samples[license.id]??null;
   const limit=Number.isFinite(license.limit)&&license.limit>0?license.limit:null;
   return {...license,used,limit,remaining:used!==null&&limit!==null?Math.max(0,limit-used):null,
     percent:used!==null&&limit!==null?used/limit*100:null,severity:capacityRisk(used,limit),
     unit:license.id==='meet'?'участников одной демо-встречи':'пользователей в демо-конфигурации'};
 });
 const issues:ResourceIssue[]=[];
 for(const row of servers.filter(row=>row.severity==='warning'||row.severity==='error')) issues.push({id:`resource:${row.id}`,text:`${row.name}: высокая иллюстративная нагрузка; возможен риск снижения качества, отказ не подтверждён`,severity:'warning',section:'solution',source:'Иллюстративный снимок ресурсов LAB',observedAt:sampleObservedAt,serviceId:row.serviceIds[0]});
 if(observed.length<nodes.length)issues.push({id:'resource:coverage',text:`Неполное покрытие: ${observed.length} из ${nodes.length} ВМ. Агрегаты отражают только представленные ВМ.`,severity:'default',section:'logs',source:'Покрытие иллюстративного снимка LAB',observedAt:sampleObservedAt});
 if(storage&&utilizationRisk(storage.percent)!=='success')issues.push({id:'resource:storage',text:'Общий пул LAB близок к заполнению; это иллюстративный риск, а не физическая ёмкость хостов',severity:'warning',section:'logs',source:'Уникальный пул LAB',observedAt:sampleObservedAt});
 for(const metric of capacity.filter(metric=>metric.severity==='warning'||metric.severity==='error'))issues.push({id:`capacity:${metric.id}`,text:`${metric.name}: ${metric.severity==='error'?'лимит достигнут в демо-сценарии':'использование близко к лимиту в демо-сценарии'}`,severity:metric.severity,section:'license',source:'Иллюстративное потребление + текущий лимит лицензии',observedAt:sampleObservedAt});
 return {servers,services:serviceRows,products,pools,cpu,ram,storage,capacity,issues,coverage:{observed:observed.length,total:nodes.length},
   overloaded:servers.filter(row=>row.severity==='warning'||row.severity==='error').length,
   warningCount:servers.filter(row=>row.severity==='warning').length,criticalCount:servers.filter(row=>row.severity==='error').length,
   observedAt:sampleObservedAt,scenario};
}
export type OperationalData = ReturnType<typeof operationalModel>;
