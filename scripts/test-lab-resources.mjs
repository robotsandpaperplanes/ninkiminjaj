import test from 'node:test';
import assert from 'node:assert/strict';
import { operationalModel, aggregateResource, capacityRisk, utilizationRisk } from '../src/on-prem/lab/resource-model.ts';
import { inventoryFor, initialServiceStates, buildPlan, newOperation, advanceOperation, applyOperationStates } from '../src/on-prem/solution-model.ts';
const licenses=[{id:'meet',name:'Встречи',limit:500},{id:'chat',name:'Чаты',limit:1000}];
function model(scenario='normal',installation='distributed') { const inventory=inventoryFor(installation);return operationalModel(inventory,initialServiceStates(inventory,installation),licenses,scenario); }
const close=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('CPU aggregation is weighted by allocated vCPU and empty/invalid samples are unknown',()=>{
 const result=aggregateResource([{used:1.8,allocated:2},{used:1.6,allocated:8}]);close(result.percent,34);close(result.used,3.4);
 assert.equal(aggregateResource([]),null);assert.equal(aggregateResource([{used:2,allocated:0}]),null);
});
test('LAB samples are deterministic, scoped to current inventory and do not mutate sources',()=>{
 const inventory=inventoryFor('distributed'),before=structuredClone(inventory);
 const a=operationalModel(inventory,initialServiceStates(inventory,'distributed'),licenses,'normal');
 assert.deepEqual(a,model());assert.deepEqual(inventory,before);
 assert.equal(a.servers.length,inventory.nodes.length);
 assert.equal(a.coverage.total,a.coverage.observed);
 assert.equal(model('normal','aio').servers.length,1);
 assert.equal(model('normal','unavailable').servers.find(row=>row.id==='media-01').cpu,null);
});
test('service shares conserve guest CPU/RAM and shared dependencies occur in one product group',()=>{
 for(const installation of ['distributed','aio','reduced','shared']) {
 const data=model('normal',installation);
 for(const server of data.servers) {
  const rows=data.services.filter(row=>row.host===server.id);
  close(rows.reduce((sum,row)=>sum+(row.cpu?.used??0),0),server.cpu?.used??0);
  close(rows.reduce((sum,row)=>sum+(row.ram?.used??0),0),server.ram?.used??0);
 }
 assert.equal(new Set(data.products.flatMap(row=>row.serviceIds)).size,data.services.length);
 assert.equal(data.products.flatMap(row=>row.serviceIds).length,data.services.length);
 close(data.products.reduce((sum,row)=>sum+(row.cpu?.used??0),0),data.cpu.used);
 assert.equal(data.pools.length,1);assert.equal(data.storage.allocated,2000);
 assert(data.servers.every(row=>row.storage===null));
 }
});
test('local overload stays visible despite a low weighted aggregate and does not become an outage',()=>{
 const data=model('hotspot');
 assert(data.cpu.percent<80);assert(data.overloaded>0);assert(data.criticalCount>0);
 assert(data.issues.some(issue=>issue.id==='resource:media-01'&&issue.severity==='warning'));
 assert.equal(data.services.find(row=>row.id==='meet-media').state,'Запущен');
});
test('coverage omits missing measurements rather than treating them as zero',()=>{
 const data=model('incomplete');assert.equal(data.coverage.observed,data.coverage.total-1);
 assert(data.issues.some(issue=>issue.id==='resource:coverage'));
 assert(data.products.some(row=>row.cpu===null));
 assert(data.capacity.every(metric=>metric.used===null&&metric.remaining===null&&metric.severity==='default'));
});
test('capacity uses current license limits, distinct units and bounded remaining capacity',()=>{
 const data=model();const meet=data.capacity.find(metric=>metric.id==='meet');
 assert.equal(meet.used,380);assert.equal(meet.limit,500);assert.equal(meet.remaining,120);assert.equal(meet.percent,76);
 assert.notEqual(meet.unit,data.capacity.find(metric=>metric.id==='chat').unit);
 assert.equal(model('capacity-limit').capacity[0].remaining,0);
 assert.equal(model('capacity-limit').capacity[0].severity,'error');
 assert.equal(capacityRisk(100,100),'error');assert.equal(capacityRisk(150,100),'error');assert.equal(capacityRisk(null,100),'default');assert.equal(capacityRisk(0,0),'default');
 assert.equal(utilizationRisk(80),'warning');assert.equal(utilizationRisk(95),'error');assert.equal(utilizationRisk(null),'default');
});
test('service actions reuse existing preflight target and dependency checks',()=>{
 const inventory=inventoryFor('distributed'),states=initialServiceStates(inventory,'distributed');
 assert(buildPlan(inventory,states,'product','service:db','off').blockers.length);
 assert.equal(buildPlan(inventory,states,'product','service:meet-media','off').services.length,1);
 assert(buildPlan(inventory,states,'product','service:meet-media','on').blockers.length);
 const unavailable=inventoryFor('unavailable');
 assert(buildPlan(unavailable,initialServiceStates(unavailable,'unavailable'),'product','service:meet-media','restart').blockers.length);
});

test('attention keeps reached capacity ahead of deadline errors and unknown coverage last', async()=>{
 const { dashboardModel }=await import('../src/on-prem/lab/dashboard-model.ts');
 const { licenseProducts }=await import('../src/on-prem/fixtures.ts');
 const inventory=inventoryFor('distributed');
 const state={version:1,scenario:'distributed',states:initialServiceStates(inventory,'distributed'),operations:[]};
 const current=Object.fromEntries(licenseProducts.map(product=>[product.id,{limit:product.id==='meet'?500:1000,until:'30.11.2026'}]));
 const snapshots={'mts-link-on-prem-solution-v1':state,'mts-link-on-prem-license-v1':{current}};
 const reached=dashboardModel(snapshots,'2026-12-01','capacity-limit');
 assert.equal(reached.issues[0].id,'capacity:meet');
 const incomplete=dashboardModel(snapshots,'2026-12-01','incomplete');
 assert.equal(incomplete.issues.at(-1).id,'resource:coverage');
});
test('a failed operation represented by its unavailable component does not duplicate that issue', async()=>{
 const { dashboardModel }=await import('../src/on-prem/lab/dashboard-model.ts');
 const scenario='unavailable',inventory=inventoryFor(scenario),states=initialServiceStates(inventory,scenario);
 const op=advanceOperation(newOperation(buildPlan(inventory,states,'solution','','off'),inventory,scenario,1000),inventory,100000);
 const state={version:1,scenario,states:applyOperationStates(states,op),operations:[op]};
 const data=dashboardModel({'mts-link-on-prem-solution-v1':state},'2026-12-01');
 assert(data.issues.some(issue=>issue.id==='meet-media'));
 assert(!data.issues.some(issue=>issue.operationId===op.id));
 assert(data.operations.some(record=>record.id===op.id));
});
