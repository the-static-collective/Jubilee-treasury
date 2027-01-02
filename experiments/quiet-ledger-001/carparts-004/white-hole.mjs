// Synthetic-only native creative gravity feedback. No actual resource transfers.
import {field} from '../carparts-003/gravity.mjs';
function orbit(seed,shock,policy,storageMode='retain'){
 const ok=(v,m)=>{if(!v)throw Error(m)};
 const kinds=['tool','power','compute'];
 ok(Number.isSafeInteger(seed)&&seed>=0&&['ordinary','low-demand','fragile','scarce-input','refusal','cost-shock'].includes(shock)&&['BUY','RECOVER','WHITE','BLUE'].includes(policy),'INVALID_WORLD');
 const draw=(...args)=>{let h=2166136261;for(const c of [seed,shock,...args].join('|'))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>16;h=Math.imul(h,2246822507);return (h>>>0)/4294967296};
 ok(['retain','bounded'].includes(storageMode),'INVALID_STORAGE_MODE');
 const grow=['WHITE','BLUE'].includes(policy),recover=policy!=='BUY',parts=[],journal=[],horizons=[];
 let cash=2500,spent=0,revenue=0,bought=0,rawBought=0,generated=0,failed=0,returned=0,lost=0,served=0,demandTotal=0,launches=0,usedGenerated=0,deepest=0,held=0,searchTruncated=0,initial=0;
 const floor=500,log=(round,type,data)=>journal.push({round,type,...data});
 const add=(kind,quality,origin,round)=>{const id='asset-'+parts.length;parts.push({id,kind,quality,origin,generation:0,wear:0,state:'available',born:round,consent:true,lineage:[]});return parts.at(-1)};
 for(const k of kinds){add(k,3,'initial',0);initial++}for(let i=0;i<4;i++){add('raw',3,'initial',0);initial++}
 const active=()=>parts.filter(p=>p.state==='available');
 const pay=n=>{ok(Number.isSafeInteger(n)&&n>=0&&cash-n>=floor,'RESERVE_BREACH');cash-=n;spent+=n};
 const retire=(p,round)=>{if(recover&&p.generation<3){p.kind='raw';p.quality=1;p.wear=0;p.generation++;p.lineage.push('retire:'+round);p.born=round;returned++;deepest=Math.max(deepest,p.generation);log(round,'COMPOST',{id:p.id,generation:p.generation})}else{p.state='lost';lost++}};
 for(let round=1;round<=60;round++){
  const demand=Object.fromEntries(kinds.map(k=>[k,shock==='low-demand'?(draw('demand',round,k)<.25?1:0):Math.floor(draw('demand',round,k)*3)]));
  demandTotal+=Object.values(demand).reduce((s,n)=>s+n,0);
  // Sensitivity: finite storage, with explicit disposal expense and loss.
  if(storageMode==='bounded'){
   const raw=active().filter(p=>p.kind==='raw').sort((a,b)=>a.quality-b.quality||a.born-b.born||a.id.localeCompare(b.id));
   while(raw.length>4&&cash-floor>=5){const p=raw.shift();pay(5);p.state='lost';lost++;log(round,'STORAGE_RELEASE',{id:p.id,cents:5});}
  }
  const purchaseCost=shock==='cost-shock'&&round>=16?320:180,rawCost=shock==='cost-shock'&&round>=16?75:35;
  // Same external acquisition rule and opportunities for every policy.
  // An absent capability may be bought; no projected proceeds fund a purchase.
  for(const kind of kinds)if(demand[kind]>0&&!active().some(p=>p.kind===kind&&p.consent)&&active().length<12&&cash-floor>=purchaseCost&&draw('offer',round,kind)>(shock==='scarce-input'?.75:.10)){
   pay(purchaseCost);add(kind,4,'purchased',round-1);bought++;log(round,'BUY',{kind,cents:purchaseCost});
  }
  if(active().filter(p=>p.kind==='raw').length<3&&active().length<12&&cash-floor>=rawCost&&draw('raw',round)>(shock==='scarce-input'?.8:.15)){
   pay(rawCost);add('raw',3,'purchased-raw',round-1);rawBought++;log(round,'BUY_RAW',{cents:rawCost});
  }
  const available=active().filter(p=>p.born<round);
  const offers=available.map(p=>({id:p.id,kind:p.kind,owner:'synthetic-steward',cost:0,quality:p.quality,consent:p.consent&&!(shock==='refusal'&&draw('consent',round,p.id)<.2),tested:true,slots:p.kind==='raw'?['am']:['am','pm']}));
  const jobs=[];const addJob=(p)=>{if(jobs.length<8)jobs.push(p)};
  for(const k of kinds)for(let i=0;i<demand[k];i++)addJob({id:'service:'+k+':'+i,kind:k,type:'service',priority:1,benefit:90,deadline:round,cost:12,consent:true,needs:[{kind:k,minQuality:1,slot:i?'pm':'am'}]});
  if(grow){
   // A raw input and a distinct operating capability are necessary.
   // A generated output has no available slots until the next round.
   for(const k of kinds){
    const supply=available.filter(p=>p.kind===k).length;
    if(supply>=2||(!demand[k]&&policy!=='BLUE'))continue;
    if(!demand[k]&&draw('explore',round,k)>.25)continue;
    addJob({id:'make:'+k,kind:k,type:'make',priority:0,benefit:demand[k]?80:20,deadline:round,cost:45,consent:true,needs:[{kind:'raw',minQuality:1,slot:'am'},{kind:'tool',minQuality:1,slot:'am'}]});
   }
  }
  const plan=field({mode:'synthetic-only',cash,floor,parts:offers,projects:jobs},'GRAVITY');
  if(plan.truncated)searchTruncated++;held+=plan.unselected.length;
  const wear=new Map(),seen=new Set();
  for(const route of plan.selection){
   const job=jobs.find(j=>j.id===route.project);ok(job&&route.items.every(x=>!seen.has(x.part+':'+x.slot)),'DOUBLE_SLOT');
   for(const x of route.items)seen.add(x.part+':'+x.slot);
   pay(route.cost);launches++;
   const inputs=route.items.map(x=>parts.find(p=>p.id===x.part));ok(inputs.every(p=>p.state==='available'&&p.born<round),'PREMATURE_OUTPUT');
   for(const p of inputs.filter(p=>p.kind!=='raw')){wear.set(p.id,(wear.get(p.id)??0)+1);if(p.origin==='generated')usedGenerated++}
   if(job.type==='service'){
    // Finite external demand; fees count only successful delivered service.
    const success=draw('service',round,job.id)<(shock==='fragile'?.68:.94);
    if(success){cash+=90;revenue+=90;served++;log(round,'SERVICE',{job:job.id,inputs:inputs.map(p=>p.id),cents:90})}else{failed++;log(round,'FAIL',{job:job.id})}
   }else{
    const raw=inputs.find(p=>p.kind==='raw'),tool=inputs.find(p=>p.kind==='tool');ok(raw&&tool&&raw.id!==tool.id,'RECIPE_INPUT');
    const success=draw('make',round,job.kind)<(shock==='fragile'?.35:.82)*Math.min(raw.quality,tool.quality)/3;
    if(success){raw.kind=job.kind;raw.origin='generated';raw.quality=Math.min(3,raw.quality+1);raw.wear=0;raw.generation++;raw.born=round;raw.lineage.push({round,tool:tool.id,output:job.kind});generated++;deepest=Math.max(deepest,raw.generation);log(round,'WHITE_HOLE',{id:raw.id,kind:raw.kind,generation:raw.generation})}
    else{failed++;raw.quality--;raw.born=round;log(round,'FAIL_MAKE',{id:raw.id,kind:job.kind});if(raw.quality<1){raw.state='lost';lost++}else returned++}
   }
  }
  for(const [id,n] of wear){const p=parts.find(x=>x.id===id);p.wear+=n;while(p.wear>=3&&p.quality>0){p.wear-=3;p.quality--}if(p.quality===0)retire(p,round)}
  ok(cash===2500+revenue-spent&&cash>=floor,'CASH_CONSERVATION');
  ok(parts.length===initial+bought+rawBought&&parts.filter(p=>p.state==='lost').length===lost,'MATERIAL_CONSERVATION');
  ok(active().length<=12&&served<=demandTotal,'CAPACITY');
  if([12,36,60].includes(round))horizons.push({years:round/12,cash,revenue,spent,served,unmet:demandTotal-served,bought,rawBought,generated,usedGenerated,returned,lost,deepest});
 }
 return {seed,shock,policy,storageMode,cash,spent,revenue,served,unmet:demandTotal-served,bought,rawBought,generated,usedGenerated,returned,lost,failed,launches,held,deepest,searchTruncated,horizons,journal,authority:'none',realSettlement:false};
}
function verifyWhite(){
 let checks=0;const ok=(v,m)=>{if(!v)throw Error(m);checks++};
 const a=orbit(60000,'ordinary','WHITE');ok(JSON.stringify(a)===JSON.stringify(orbit(60000,'ordinary','WHITE')),'deterministic');
 ok(a.cash===2500+a.revenue-a.spent,'cash');ok(a.horizons.map(x=>x.years).join(',')==='1,3,5','horizons');
 ok(orbit(60000,'ordinary','BUY').generated===0,'buy control');ok(orbit(60000,'ordinary','RECOVER').generated===0,'recovery control');ok(a.authority==='none'&&!a.realSettlement,'no authority');
 const rows=[];for(const shock of ['ordinary','low-demand','fragile','scarce-input','refusal','cost-shock'])for(let seed=60000;seed<60048;seed++)for(const policy of ['BUY','RECOVER','WHITE','BLUE']){const {journal,...r}=orbit(seed,shock,policy);rows.push(r)}
 const summary=['BUY','RECOVER','WHITE','BLUE'].map(policy=>{const sub=rows.filter(r=>r.policy===policy),o={policy,runs:sub.length};for(const k of ['cash','spent','revenue','served','unmet','bought','rawBought','generated','usedGenerated','returned','lost','failed','launches','searchTruncated'])o[k]=sub.reduce((s,r)=>s+r[k],0);o.maxGeneration=Math.max(...sub.map(r=>r.deepest));o.horizons=[1,3,5].map(years=>{const h=sub.map(r=>r.horizons.find(x=>x.years===years));return {years,served:h.reduce((s,x)=>s+x.served,0),spent:h.reduce((s,x)=>s+x.spent,0),generated:h.reduce((s,x)=>s+x.generated,0)}});return o});
 const contrasts=['WHITE','BLUE'].map(policy=>{const p=rows.filter(x=>x.policy===policy),b=rows.filter(x=>x.policy==='BUY');return {policy,moreServed:p.filter((x,i)=>x.served>b[i].served).length,equalServed:p.filter((x,i)=>x.served===b[i].served).length,lessServed:p.filter((x,i)=>x.served<b[i].served).length,lessSpent:p.filter((x,i)=>x.spent<b[i].spent).length}});
 ok(rows.length===1152,'matched runs');ok(summary[2].generated>0,'creation exercised');ok(summary[2].usedGenerated>0,'descendant use exercised');ok(summary[2].returned>0,'compost exercised');ok(rows.every(r=>r.cash>=500),'reserve invariant');ok(rows.every(r=>r.served+r.unmet>=0),'demand');ok(contrasts.every(c=>c.moreServed+c.equalServed+c.lessServed===288),'matched comparison');
 return {checks,worlds:288,executions:rows.length,summary,contrasts,rows};
}
export {orbit,verifyWhite};

function storageSensitivity(){
 const rows=[];for(const shock of ['ordinary','low-demand','fragile','scarce-input','refusal','cost-shock'])for(let seed=61000;seed<61024;seed++)for(const policy of ['BUY','RECOVER','WHITE','BLUE'])for(const storageMode of ['retain','bounded']){const x=orbit(seed,shock,policy,storageMode);rows.push({seed,shock,policy,storageMode,served:x.served,spent:x.spent,bought:x.bought,lost:x.lost,generated:x.generated,unmet:x.unmet})}
 const summary=[];for(const policy of ['BUY','RECOVER','WHITE','BLUE'])for(const storageMode of ['retain','bounded']){const sub=rows.filter(x=>x.policy===policy&&x.storageMode===storageMode);const o={policy,storageMode,runs:sub.length};for(const k of ['served','spent','bought','lost','generated','unmet'])o[k]=sub.reduce((s,x)=>s+x[k],0);summary.push(o)}
 if(rows.length!==1152)throw Error('SENSITIVITY_COUNT');return {worlds:144,executions:rows.length,summary,rows};
}
export {storageSensitivity};
