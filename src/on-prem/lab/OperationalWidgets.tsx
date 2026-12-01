import { Fragment, useEffect, useState } from 'react';
import { Alert, Box, Button, Collapse, Divider, Drawer, IconButton, LinearProgress, Stack, Tab, Tabs, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableSortLabel, TextField, Typography } from '@mui/material';
import { CloseOutlined, ExpandMoreOutlined } from '@mui/icons-material';
import type { OnPremSection } from '../../app/routes';
import { actionNames, buildPlan, type Action } from '../solution-model';
import type { DashboardData } from './dashboard-model';
import { productMeta, severityForOperation } from './dashboard-model';
import { operationLabels, type OverviewOperation } from './overview-model';
import { utilizationRisk, type OperationalData, type ResourceValue } from './resource-model';
import { Section, Status, StatusIcon, Text } from './dashboard-ui';
const scopeName=(scope:string)=>productMeta[scope]?.name??(scope==='disk'?'Диск / Документы':scope);
const number=(value:number)=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1}).format(value);
function ResourceBar({value,unit}:{value:ResourceValue|null;unit:string}) {
 const risk=utilizationRisk(value?.percent??null);
 return value?<Box sx={{minWidth:100}}><Typography variant="caption">{number(value.used)} / {number(value.allocated)} {unit} · {number(value.percent)}%</Typography><LinearProgress aria-label={`Использование ${unit}`} variant="determinate" value={Math.min(100,value.percent)} color={risk==='default'?'info':risk} sx={{mt:.5,height:4,bgcolor:'action.hover'}}/></Box>:<Typography variant="caption" color="text.secondary">Нет данных</Typography>;
}
export function CapacityWidget({data,compact=false,navigate}:{data:OperationalData;compact?:boolean;navigate:(section:OnPremSection)=>void}) {
 const records=compact?data.capacity.filter(metric=>metric.id==='meet'):data.capacity;
 return <Section title={compact?'Ёмкость Встреч':'Использование лицензий'} action={!compact?<Button size="small" onClick={()=>navigate('license')}>Открыть лицензии</Button>:undefined}>
 <Typography variant="caption" color="text.secondary">Иллюстративное потребление LAB · {data.observedAt}</Typography>
 {records.map(metric=><Stack key={metric.id} gap={.75}><Stack direction="row" justifyContent="space-between" gap={1}><Typography variant="body2">{metric.name}</Typography><Status severity={metric.severity} label={metric.severity==='default'?'Неизвестно':metric.severity==='error'?'Демо-лимит достигнут':metric.severity==='warning'?'Близко к лимиту':'Ниже демо-порога'}/></Stack><Text>Используется {metric.used??'—'} / {metric.limit??'—'} · Осталось {metric.remaining??'—'}</Text><Typography variant="caption" color="text.secondary">{metric.unit}{metric.percent!==null?` · ${number(metric.percent)}% лимита`:''}</Typography>{metric.percent!==null&&<LinearProgress aria-label={`Использование лимита: ${metric.name}`} variant="determinate" value={Math.min(100,metric.percent)} color={metric.severity==='default'?'info':metric.severity}/>}</Stack>)}
 {!records.length&&<Text>Применимые лимиты не получены.</Text>}
 <Text>Лимит лицензии не гарантирует готовность будущего мероприятия. Демо-порог предупреждения — 80%; единицы и правила требуют подтверждения.</Text>
 {compact&&<Button size="small" onClick={()=>navigate('license')} sx={{alignSelf:'flex-start'}}>Открыть лицензии</Button>}
 </Section>;
}
export function ResourceSummary({data,compact=false}:{data:OperationalData;compact?:boolean}) {
 const complete=data.coverage.total>0&&data.coverage.observed===data.coverage.total;
 return <Section title="Ресурсы инсталляции"><Typography variant="caption" color="text.secondary">Иллюстративный снимок LAB · {data.observedAt}</Typography><Box><Status severity={complete?'info':'default'} label={`Покрытие: ${data.coverage.observed} из ${data.coverage.total} ВМ`}/></Box>
 <Stack gap={1.5}>{(['cpu','ram','storage'] as const).filter(key=>!compact||key!=='storage'||data.storage&&data.storage.percent>=80).map(key=>{
  const values=key==='storage'?data.pools.map(pool=>({percent:pool.used/pool.allocated*100})):data.servers.flatMap(server=>server[key]?[server[key]!]:[]);
  const warnings=values.filter(value=>utilizationRisk(value.percent)==='warning').length;
  const critical=values.filter(value=>utilizationRisk(value.percent)==='error').length;
  return <Box key={key}><Stack direction="row" justifyContent="space-between"><Typography variant="body2">{{cpu:'CPU · выделенные vCPU',ram:'RAM · гостевая память',storage:'Общий пул · логическая ёмкость'}[key]}</Typography></Stack><ResourceBar value={data[key]} unit={key==='cpu'?'vCPU':'ГиБ'}/><Typography variant="caption" color="text.secondary">{warnings} предупреждений · {critical} критических значений</Typography></Box>;
 })}</Stack>
 <Text>CPU взвешен по выделенным vCPU; RAM — сумма совместимых гостевых измерений. Физические ресурсы хостов не измеряются. {data.overloaded} ВМ с риском нагрузки.</Text>
 {!compact&&<Text>Общий пул учитывается один раз. Диски ВМ и физически свободное место не суммируются. Пороги LAB: 80% / 95%; длительность нагрузки не измеряется.</Text>}
 </Section>;
}
type Group='products'|'servers'|'services';
type Sort='name'|'cpu'|'ram'|'storage';
export function ResourceTable({data,onService}:{data:OperationalData;onService:(id:string)=>void}) {
 const [group,setGroup]=useState<Group>('servers');
 const [query,setQuery]=useState('');
 const [sort,setSort]=useState<Sort>('cpu');
 const [descending,setDescending]=useState(true);
 const [expanded,setExpanded]=useState<string|null>(null);
 const rows=data[group].filter(row=>(row.name+' '+row.host+' '+scopeName(row.scope)).toLocaleLowerCase('ru').includes(query.toLocaleLowerCase('ru'))).slice().sort((a,b)=>{
  if(sort==='name')return a.name.localeCompare(b.name,'ru')*(descending?-1:1);
  const left=a[sort]?.percent,right=b[sort]?.percent;
  if(left===undefined)return right===undefined?a.name.localeCompare(b.name):1;
  if(right===undefined)return -1;
  return (left-right)*(descending?-1:1)||a.name.localeCompare(b.name);
 });
 function order(next:Sort){if(sort===next)setDescending(!descending);else{setSort(next);setDescending(next!=='name');}}
 return <Section title="Использование ресурсов"><Text>Иллюстративные данные LAB. Ресурсы сервисов делятся поровну внутри ВМ для демонстрации; это не измерения контейнеров. Общие зависимости не дублируются по продуктам.</Text>
 <Tabs value={group} onChange={(_,value:Group)=>{setGroup(value);setExpanded(null);}} aria-label="Группировка ресурсов" variant="scrollable"><Tab value="products" label="Продукты"/><Tab value="servers" label="Серверы"/><Tab value="services" label="Сервисы"/></Tabs>
 <TextField size="small" label="Поиск ресурсов" value={query} onChange={event=>setQuery(event.target.value)} sx={{maxWidth:360}}/>
 <TableContainer sx={{maxHeight:520}}><Table size="small" stickyHeader aria-label="Ресурсы LAB" sx={{minWidth:900}}><TableHead><TableRow>{([['name',group==='products'?'Продукт / область':group==='servers'?'ВМ / сервер':'Сервис'],['cpu','CPU'],['ram','RAM'],['storage','Хранилище']] as const).map(([key,label])=><TableCell key={key} sortDirection={sort===key?(descending?'desc':'asc'):false}><TableSortLabel active={sort===key} direction={descending?'desc':'asc'} onClick={()=>order(key)}>{label}</TableSortLabel></TableCell>)}<TableCell>Состояние / ресурсный сигнал</TableCell><TableCell>{group==='services'?'Область':'Сервисы'}</TableCell><TableCell>Действия</TableCell></TableRow></TableHead><TableBody>{rows.map(row=><Fragment key={row.id}><TableRow hover><TableCell><Typography variant="body2">{row.name}</Typography><Typography variant="caption" color="text.secondary">{group==='services'?row.host:row.scope}</Typography></TableCell><TableCell><ResourceBar value={row.cpu} unit="vCPU"/></TableCell><TableCell><ResourceBar value={row.ram} unit="ГиБ"/></TableCell><TableCell><ResourceBar value={row.storage} unit="ГиБ"/></TableCell><TableCell><Typography variant="caption" component="div">{row.state}</Typography><Status severity={row.severity==='error'?'warning':row.severity} label={row.severity==='default'?'Неполные данные':row.severity==='success'?'Ниже демо-порогов':'Риск нагрузки (LAB)'}/></TableCell><TableCell>{group==='services'?scopeName(row.scope):row.serviceIds.length}</TableCell><TableCell>{group==='services'?<Button size="small" onClick={()=>onService(row.id)}>Посмотреть сервис</Button>:<IconButton size="small" aria-label={`Подробности: ${row.name}`} aria-expanded={expanded===row.id} onClick={()=>setExpanded(expanded===row.id?null:row.id)}><ExpandMoreOutlined/></IconButton>}</TableCell></TableRow>{group!=='services'&&<TableRow><TableCell colSpan={7} sx={{p:0,border:0}}><Collapse in={expanded===row.id}><Stack gap={1} sx={{p:2}}><Text>Узлы: {row.host}. {row.state}. Пул хранения показывается отдельно, достоверной атрибуции по этой строке нет.</Text><Stack direction="row" gap={1} flexWrap="wrap">{row.serviceIds.map(id=><Button size="small" key={id} onClick={()=>onService(id)}>{data.services.find(service=>service.id===id)?.name??id}</Button>)}</Stack></Stack></Collapse></TableCell></TableRow>}</Fragment>)}{!rows.length&&<TableRow><TableCell colSpan={7}>Подходящих записей нет.</TableCell></TableRow>}</TableBody></Table></TableContainer>
 </Section>;
}
export function ServiceDetails({id,data,onClose,navigate,openOperation,serviceAction}:{id:string|null;data:DashboardData;onClose:()=>void;navigate:(section:OnPremSection)=>void;openOperation:(operation:OverviewOperation)=>void;serviceAction?: (id:string,action:Action)=>void}) {
 const [tab,setTab]=useState(0);
 useEffect(()=>setTab(0),[id]);
 const service=data.components.find(component=>component.id===id);
 const resource=data.monitoring.services.find(row=>row.id===id);
 const history=data.solution?.operations.filter(op=>id&&op.serviceIds.includes(id))??[];
 const busy=data.solution?.operations.some(op=>['running','pending'].includes(op.status));
 const settings=service?.owners.length===1?productMeta[service.owners[0]]?.destination:undefined;
 return <Drawer anchor="right" open={!!id} onClose={onClose} slotProps={{paper:{sx:{width:520,maxWidth:'100vw',p:2,top:64,height:'calc(100dvh - 64px)'},role:'dialog','aria-label':'Сведения о сервисе'}}}>
 <Stack direction="row" gap={1} alignItems="center"><Typography variant="h6" component="h2" flex={1}>{service?.name??'Сервис отсутствует в текущей конфигурации'}</Typography><IconButton aria-label="Закрыть сведения о сервисе" onClick={onClose}><CloseOutlined/></IconButton></Stack>
 <Tabs value={tab} onChange={(_,value:number)=>setTab(value)} variant="scrollable" aria-label="Сведения о сервисе"><Tab label="Состояние"/><Tab label="Ресурсы"/><Tab label="Настройки"/><Tab label="Операции"/></Tabs>
 {service&&<Stack gap={2} sx={{pt:2,overflowY:'auto',minHeight:0}}>
 {tab===0&&<><Box><Status severity={service.severity} label={service.label}/></Box><Text>ВМ: {service.node}. Области: {service.owners.map(scopeName).join(', ')||'общая инфраструктура'}.</Text><Typography variant="subtitle2">Зависимости</Typography>{service.dependsOn.map(dependency=><Text key={dependency}>{data.components.find(component=>component.id===dependency)?.name??dependency}</Text>)}<Typography variant="subtitle2">Зависящие сервисы</Typography>{data.components.filter(component=>component.dependsOn.includes(service.id)).map(component=><Text key={component.id}>{component.name}</Text>)}<Alert severity="info">Исполнение демонстрационное. Подтверждение и проверка воздействия выполняются в существующем управлении решением. Авторизация реальных серверов не подключена.</Alert>
 <Stack direction="row" gap={1} flexWrap="wrap">{(['on','off','restart'] as Action[]).map(action=>{
  const plan=data.inventory&&data.solution?buildPlan(data.inventory,data.solution.states,'product','service:'+service.id,action):null;
  return <Stack key={action} gap={.5}><Button variant="outlined" size="small" disabled={!serviceAction||busy||!plan||!!plan.blockers.length} onClick={()=>{onClose();serviceAction?.(service.id,action);}}>{actionNames[action]}</Button>{plan?.blockers.length? <Typography variant="caption" color="text.secondary" sx={{maxWidth:200}}>{plan.blockers.join(' ')}</Typography>:null}</Stack>;
 })}</Stack><Button size="small" onClick={()=>navigate('logs')}>Открыть диагностику</Button></>}
 {tab===1&&<><Text>Иллюстративная атрибуция LAB · {data.monitoring.observedAt}. Значения не являются актуальными измерениями остановленных сервисов.</Text><ResourceBar value={resource?.cpu??null} unit="vCPU"/><ResourceBar value={resource?.ram??null} unit="ГиБ"/><Text>Атрибуция хранилища сервису отсутствует. История измерений не предоставлена.</Text></>}
 {tab===2&&<><Text>Отдельные редактируемые настройки сервиса не смоделированы.</Text>{settings&&<Button size="small" onClick={()=>navigate(settings)}>Открыть существующий раздел</Button>}</>}
 {tab===3&&<>{history.map(op=><Box key={op.id}><Typography variant="body2">{actionNames[op.action]} · {op.date} МСК</Typography><Status severity={severityForOperation(op.status)} label={operationLabels[op.status]}/><Button size="small" onClick={()=>{onClose();const record=data.operations.find(record=>record.id===op.id);if(record)openOperation(record);}}>Посмотреть операцию</Button></Box>)}{!history.length&&<Text>Операций с этим сервисом пока нет.</Text>}</>}
 </Stack>}
 </Drawer>;
}
