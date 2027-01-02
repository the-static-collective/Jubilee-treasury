// Synthetic-only closed-loop component lifecycle. Native parent assay and failure replay.
import {market,specimen} from '../compost-market-001/market.mjs';
function ripple(source,policy,stress='ordinary'){
 const ok=(x,m)=>{if(!x)throw Error(m)},valid=n=>Number.isSafeInteger(n)&&n>=0;
 ok(['DISCARD','SELL','REUSE','COMPOSE','RECURSE'].includes(policy)&&['ordinary','low-demand','fragile','expensive-storage','labor-short'].includes(stress),'INVALID_POLICY');
 ok(source&&valid(source.parent.quantity)&&valid(source.seed)&&source.parent.quantity<=3,'INVALID_PARENT');
 const draw=(...args)=>{let h=2166136261;for(const c of [source.seed,source.shock,stress,...args].join('|'))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296};
 const initial=3000,parts=[],projects=[],events=[],horizons=[];let cash=initial,externalIn=0,externalOut=0,inspection=0,storage=0,transport=0,labor=0,purchase=0,sale=0,production=0,served=0,unmet=0,partMonths=0,discarded=0,exported=0,newParts=0,launches=0,failures=0,returns=0,deepest=0;
 const log=(month,type,fields)=>events.push({month,type,...fields});
 const pay=(n,key)=>{ok(valid(n)&&cash>=n,'UNFUNDED');cash-=n;externalOut+=n;if(key==='inspection')inspection+=n;if(key==='storage')storage+=n;if(key==='transport')transport+=n;if(key==='labor')labor+=n;if(key==='purchase')purchase+=n};
 const credit=(n,key)=>{ok(valid(n),'BAD_RECEIPT');cash+=n;externalIn+=n;if(key==='sale')sale+=n;else production+=n};
 const acquire=(id,quality,generation,ancestors)=>parts.push({id,quality,generation,ancestors,state:'idle'});
 const original=source.parent.quantity;
 if(policy==='DISCARD')discarded=original;
 else {
  const recoverable=Math.min(original,source.assumption.recoverable),cost=source.assumption.cost;
  // Reperform the actual parent assay reducer, with no assumed previous sale.
  const input={mode:'synthetic-only',quantity:original,sellerCash:cash,buyerCash:1200,owner:'project-owner',buyer:'parts-buyer'};
  const es=[{id:'assay',type:'assay',actor:'project-owner',reviewer:'fixture-inspector',recoverable,cost}];
  if(policy==='SELL'&&source.assumption.hasBuyer)for(let i=0;i<recoverable;i++){
   const lot='part-'+i,order='sale-'+i,ask=source.assumption.ask;
   for(const [type,actor,fields] of [['list',input.owner,{lot,ask,mode:'sale'}],['offer',input.buyer,{order,lot,price:ask}],['accept',input.owner,{order}],['deliver',input.owner,{order}],['confirm',input.buyer,{order}]])es.push({id:'e-'+es.length,type,actor,...fields});
  }
  const result=market(input,es);pay(result.assayCost,'inspection');credit(result.proceeds,'sale');discarded=result.loss;
  for(const [id,p] of result.lots)if(p.owner===input.owner)acquire(id,2+Math.floor(draw('initial',id)*3),0,[source.parent.id]);else exported++;
 }
 // Five strategies receive the same external service demand and initial cash.
 // The common baseline can buy new components. Recursive modes can use existing
 // components instead; purchases never become fictitious income.
 for(let month=1;month<=60;month++){
  const demand=stress==='low-demand'?(month%4===0?1:0):Math.floor(draw('demand',month)*4);
  const hourly=stress==='labor-short'?1:4,availableLabor={left:hourly};
  for(const p of projects.filter(p=>p.state==='active'&&p.end===month)){
   p.state='retired';
   for(const id of p.parts){const item=parts.find(x=>x.id===id);ok(item.state==='active','DOUBLE_USE');
    if(policy==='RECURSE'&&item.quality>1){item.quality--;item.generation++;item.ancestors.push(p.id);item.state='idle';returns++;deepest=Math.max(deepest,item.generation);log(month,'COMPOST_RETURN',{id,generation:item.generation})}
    else{item.state='discarded';discarded++}
   }
  }
  let idle=parts.filter(p=>p.state==='idle');
  // Pay storage before matching, discard if storage cannot be funded.
  for(const item of idle){const fee=stress==='expensive-storage'?22:2;if(cash>=fee)pay(fee,'storage');else{item.state='discarded';discarded++}}
  let capacity=projects.filter(p=>p.state==='active').reduce((s,p)=>s+p.capacity,0);
  while(capacity<demand&&availableLabor.left>0){
   idle=parts.filter(p=>p.state==='idle').sort((a,b)=>b.quality-a.quality||a.id.localeCompare(b.id));
   let size=['COMPOSE','RECURSE'].includes(policy)&&demand-capacity>=2&&idle.length>=2&&availableLabor.left>=2?2:1;
   // SELL and DISCARD do not use unsold legacy parts; they remain stranded.
   let selected=['REUSE','COMPOSE','RECURSE'].includes(policy)?idle.slice(0,size):[];
   const missing=size-selected.length, cost=missing*240+size*30+size*20;
   if(cash<cost)break;
   for(let i=0;i<missing;i++){const id='new-'+newParts++;pay(240,'purchase');acquire(id,4,0,[]);selected.push(parts.at(-1))}
   pay(size*30,'labor');pay(size*20,'transport');availableLabor.left-=size;
   const id='project-'+month+'-'+launches++;
   // Outcome keyed to month and attempt, not chosen policy. Quality degrades.
   const probability=(stress==='fragile'?.35:.82)*Math.min(...selected.map(x=>x.quality))/4;
   const success=draw('activation',month,launches)<probability;
   for(const item of selected){ok(item.state==='idle','DOUBLE_USE');item.state=success?'active':'failed'}
   log(month,'ACTIVATION',{id,parts:selected.map(x=>x.id),success});
   if(success){const output=size===2?3:1;projects.push({id,parts:selected.map(x=>x.id),capacity:output,end:month+3,state:'active'});capacity+=output}
   else{failures++;for(const item of selected){if(policy==='RECURSE'&&item.quality>1){item.quality--;item.generation++;item.ancestors.push(id);item.state='idle';returns++;deepest=Math.max(deepest,item.generation)}else{item.state='discarded';discarded++}}}
  }
  // Finite paying customers; additional unused capacity earns nothing.
  const fulfilled=Math.min(demand,capacity);served+=fulfilled;unmet+=demand-fulfilled;credit(fulfilled*90,'production');
  partMonths+=parts.filter(p=>p.state==='active').length;
  ok(cash===initial+externalIn-externalOut&&cash>=0,'CASH_CONSERVATION');
  ok(original+newParts===discarded+exported+parts.filter(p=>p.state!=='discarded').length,'MATERIAL_CONSERVATION');
  const activeIds=projects.filter(p=>p.state==='active').flatMap(p=>p.parts);ok(new Set(activeIds).size===activeIds.length,'NO_DOUBLE_ALLOCATION');
  if([12,36,60].includes(month))horizons.push({years:month/12,cash,netExternal:externalIn-externalOut,served,unmet,purchase,partMonths,returns,deepest,storage,failures});
 }
 return {policy,stress,seed:source.seed,shock:source.shock,original,initial,cash,externalIn,externalOut,inspection,storage,transport,labor,purchase,sale,production,served,unmet,partMonths,discarded,exported,newParts,launches,failures,returns,deepest,horizons,events,authority:'none',realSettlement:false};
}
function runBenchmark(){
 const sources=[];for(const shock of ['normal','correlated','prolonged','merchant-refusal','redemption-outage','redemption-run','credit-default','failed-generation'])for(let seed=40000;seed<40048;seed++){const s=specimen(seed,shock);if(s)sources.push(s)}
 const rows=[];for(const source of sources)for(const stress of ['ordinary','low-demand','fragile','expensive-storage','labor-short'])for(const policy of ['DISCARD','SELL','REUSE','COMPOSE','RECURSE']){const {events,...r}=ripple(source,policy,stress);rows.push(r)}
 const summary=['DISCARD','SELL','REUSE','COMPOSE','RECURSE'].map(policy=>{const a=rows.filter(x=>x.policy===policy);return {policy,runs:a.length,horizons:[1,3,5].map(years=>{const z=a.map(x=>x.horizons.find(h=>h.years===years)),o={years};for(const k of ['netExternal','served','unmet','purchase','partMonths','returns','storage','failures'])o[k]=z.reduce((s,x)=>s+x[k],0);return o}),sale:a.reduce((s,x)=>s+x.sale,0),maxGeneration:Math.max(...a.map(x=>x.deepest))}});
 return {sourceFailures:sources.length,worlds:sources.length*5,executions:rows.length,summary,rows};
}
function verifyRipple(){
 let checks=0;const ok=(v,m)=>{if(!v)throw Error(m);checks++};
 const s=specimen(40001,'failed-generation')??specimen(40000,'failed-generation'),a=ripple(s,'RECURSE');
 ok(JSON.stringify(a)===JSON.stringify(ripple(s,'RECURSE')),'determinism');ok(a.cash===a.initial+a.externalIn-a.externalOut,'cash');ok(a.horizons.map(x=>x.years).join(',')==='1,3,5','horizons');
 ok(ripple(s,'DISCARD').inspection===0,'discard control');ok(ripple(s,'SELL').returns===0,'sale no recursive return');ok(a.authority==='none'&&!a.realSettlement,'no authority');
 const b=runBenchmark();ok(b.sourceFailures===124,'parent failures');ok(b.executions===3100,'matched executions');ok(b.rows.every(x=>x.cash>=0&&x.served+x.unmet>=0),'bounded outcomes');ok(b.summary.find(x=>x.policy==='RECURSE').maxGeneration>0,'recursive return exercised');ok(b.rows.every(x=>x.externalOut===x.inspection+x.storage+x.transport+x.labor+x.purchase),'expense decomposition');ok(b.rows.every(x=>x.externalIn===x.sale+x.production),'income decomposition');
 return {checks,...b};
}
export {ripple,runBenchmark,verifyRipple};
