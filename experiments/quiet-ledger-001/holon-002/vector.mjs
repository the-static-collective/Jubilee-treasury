// HOLON 002 synthetic-only typed economic vector navigation. No actual economic effects.
import {replay} from '../holon-001/fruit.mjs';
function model(seed,regime){
 const ok=(x,m)=>{if(!x)throw Error(m)};
 ok(Number.isSafeInteger(seed)&&seed>=0&&['ordinary','offline','scarce','rights-hold','weak-demand','expensive'].includes(regime),'INVALID_WORLD');
 const draw=(...args)=>{let h=2166136261;for(const c of [seed,regime,...args].join('|'))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>16;return(h>>>0)/4294967296};
 const dimensions=['local:machine-hour','local:material-unit','local:artifact','local:design','remote:design','remote:server-hour','remote:operator-hour','remote:artifact','local:service','remote:service','cash:cent'];
 const v=Object.fromEntries(dimensions.map(k=>[k,0]));
 Object.assign(v,{'local:machine-hour':2+Math.floor(draw('machine')*5),'local:material-unit':1+Math.floor(draw('material')*3),'remote:server-hour':regime==='offline'?0:2+Math.floor(draw('server')*5),'remote:operator-hour':regime==='scarce'?1:3,'cash:cent':regime==='scarce'?100:180});
 const cost=regime==='expensive'?60:20;
 const rules=[
  {id:'physical-build',at:'local',take:{'local:machine-hour':2,'local:material-unit':1},need:{},give:{'local:artifact':1},max:3,allowed:true},
  {id:'document',at:'local',take:{'local:machine-hour':1},need:{'local:artifact':1},give:{'local:design':1},max:1,allowed:true},
  {id:'publish',at:'crossing',take:{'cash:cent':cost},need:{'local:design':1},give:{'remote:design':1},max:1,allowed:regime!=='offline'&&regime!=='rights-hold'},
  {id:'instantiate',at:'remote',take:{'remote:server-hour':2,'remote:operator-hour':1},need:{'remote:design':1},give:{'remote:artifact':1},max:3,allowed:regime!=='offline'},
  {id:'local-delivery',at:'local',take:{'local:machine-hour':1},need:{'local:artifact':1},give:{'local:service':1},max:4,allowed:true},
  {id:'remote-delivery',at:'remote',take:{'remote:server-hour':1},need:{'remote:artifact':1},give:{'remote:service':2},max:3,allowed:regime!=='offline'},
  {id:'buy-local-service',at:'local',take:{'cash:cent':80},need:{},give:{'local:service':1},max:2,allowed:true},
  {id:'buy-remote-service',at:'remote',take:{'cash:cent':100},need:{},give:{'remote:service':1},max:2,allowed:regime!=='offline'}
 ];
 const target={'local:service':1+Math.floor(draw('local-demand')*2),'remote:service':regime==='weak-demand'?0:2+Math.floor(draw('remote-demand')*3)};
 return {mode:'synthetic-only',seed,regime,dimensions,opening:v,rules,target,edges:[{from:'local',to:'remote',method:'publish',allowed:regime!=='offline'&&regime!=='rights-hold'}],floor:20};
}
function navigate(w,policy){
 const ok=(v,m)=>{if(!v)throw Error(m)},int=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000;
 ok(w.mode==='synthetic-only'&&['DIRECT','GREEDY','VECTOR'].includes(policy)&&Array.isArray(w.dimensions)&&w.dimensions.length<=16&&new Set(w.dimensions).size===w.dimensions.length&&w.dimensions.every(k=>typeof k==='string'&&k.includes(':')),'INVALID_WORLD');
 const dims=w.dimensions,keys=o=>Object.keys(o),validMap=o=>o&&keys(o).every(k=>dims.includes(k)&&int(o[k]));
 ok(validMap(w.opening)&&dims.every(k=>Object.hasOwn(w.opening,k))&&validMap(w.target)&&keys(w.target).every(k=>k.endsWith(':service'))&&int(w.floor)&&w.opening['cash:cent']>=w.floor,'INVALID_VECTOR');
 ok(w.rules.length<=12&&new Set(w.rules.map(r=>r.id)).size===w.rules.length&&w.rules.every(r=>typeof r.id==='string'&&validMap(r.take)&&validMap(r.need)&&validMap(r.give)&&keys(r.take).length>0&&Object.values(r.take).some(n=>n>0)&&keys(r.give).length>0&&Object.values(r.give).every(n=>n>0)&&int(r.max)&&r.max<=5&&typeof r.allowed==='boolean'),'INVALID_PROGRAM');
 const rules=w.rules;
 function step(s,r,i){
  if(!r.allowed||s.counts[i]>=r.max)return null;
  if(r.at==='crossing'&&!w.edges.some(e=>e.method===r.id&&e.from==='local'&&e.to==='remote'&&e.allowed))return null;
  // Read dependencies and consumed quantities must coexist; no implicit conversion.
  for(const k of dims)if(s.v[k]<(r.take[k]??0)+(r.need[k]??0))return null;
  const v={...s.v};for(const k of dims)v[k]+=(r.give[k]??0)-(r.take[k]??0);
  if(v['cash:cent']<w.floor||!Object.values(v).every(int))return null;
  const counts=[...s.counts];counts[i]++;
  return {v,counts,path:[...s.path,r.id]};
 }
 const measure=s=>({fulfilled:keys(w.target).reduce((a,k)=>a+Math.min(w.target[k],s.v[k]),0),cash:s.v['cash:cent'],steps:s.path.length});
 const compare=(a,b)=>{const x=measure(a),y=measure(b);return x.fulfilled-y.fulfilled||x.cash-y.cash||y.steps-x.steps};
 const start={v:{...w.opening},counts:rules.map(()=>0),path:[]};
 let best=start,visited=0,truncated=false;
 const maxDepth=8;
 if(policy!=='VECTOR'){
  let s=start;
  for(let depth=0;depth<maxDepth;depth++){
   const choices=rules.map((r,i)=>step(s,r,i)).filter(Boolean).filter(x=>policy==='DIRECT'?x.path.at(-1).startsWith('buy-'):true).sort((a,b)=>compare(b,a));
   // Myopic controller only performs operations improving immediately fulfilled needs.
   if(!choices.length||measure(choices[0]).fulfilled<=measure(s).fulfilled)break;
   s=choices[0];best=s;
  }
 }else{
  const memo=new Map();
  function search(s){
   if(++visited>30000){truncated=true;return}
   if(compare(s,best)>0)best=s;
   if(s.path.length>=maxDepth||truncated)return;
   const key=JSON.stringify([dims.map(k=>s.v[k]),s.counts]);
   if(memo.has(key))return;memo.set(key,true);
   const choices=rules.map((r,i)=>step(s,r,i)).filter(Boolean).sort((a,b)=>compare(b,a));
   for(const x of choices){if(truncated)break;search(x)}
  }
  search(start);
 }
 // Independently replay selected path, keeping each typed input/output separate.
 let state=start;const journal=[];
 for(const name of best.path){const i=rules.findIndex(r=>r.id===name),r=rules[i],next=step(state,r,i);ok(next,'REPLAY_REFUSED');
  journal.push({id:'event-'+journal.length,method:name,location:r.at,consumed:{...r.take},required:{...r.need},produced:{...r.give},before:{...state.v},after:{...next.v}});
  state=next;
 }
 ok(JSON.stringify(state)===JSON.stringify(best),'REPLAY_MISMATCH');
 for(const k of dims)ok(w.opening[k]+journal.reduce((s,e)=>s+(e.produced[k]??0)-(e.consumed[k]??0),0)===state.v[k],'DIMENSION_BALANCE');
 const fulfilled=Object.fromEntries(keys(w.target).map(k=>[k,Math.min(w.target[k],state.v[k])]));
 return {policy,seed:w.seed,regime:w.regime,vector:state.v,fulfilled,unmet:Object.fromEntries(keys(w.target).map(k=>[k,w.target[k]-fulfilled[k]])),cashSpent:w.opening['cash:cent']-state.v['cash:cent'],path:state.path,journal,visited,truncated,authority:'none',realSettlement:false};
}
function fruitCrossing(w,result){
 // Native HOLON 001 receives only service outputs actually produced by the
 // replayed synthetic program. A request cannot issue against a projection.
 const checked=navigate(w,result.policy);
 if(JSON.stringify(checked)!==JSON.stringify(result))throw Error('RESULT_TAMPERED');
 const people=['provider','worker','reviewer'],events=[];
 const add=(type,actor,fields)=>events.push({id:'e'+events.length,type,actor,...fields});
 add('node','provider',{node:'workstation',kind:'CAPABILITY',parts:[],approvers:['provider']});
 add('node','provider',{node:'network',kind:'HOLON',parts:['workstation'],approvers:['provider']});
 const issued=[];
 for(const [k,quantity] of Object.entries(checked.fulfilled)){
  if(!quantity)continue;
  const index=issued.length,act='crossing-'+index;
  add('agreement','provider',{act,worker:'worker',unit:k,limit:quantity,workerBps:10000,expiry:7,approvers:['provider','worker'],holon:'network'});
  add('assay','provider',{act,reviewer:'reviewer',evidence:'simulated-output-'+index,quantity,success:true});
  add('issue','provider',{act});issued.push({unit:k,quantity});
 }
 const native=replay({mode:'synthetic-only',people,cash:{}},events);
 if(native.lots.length!==issued.length||native.lots.some(([,l],i)=>l.quantity!==issued[i].quantity||l.unit!==issued[i].unit))throw Error('NATIVE_MISMATCH');
 return {issued,native,authority:'none',realSettlement:false};
}
function verify(){
 let checks=0;const ok=(v,m)=>{if(!v)throw Error(m);checks++},reject=(f,m)=>{let r=false;try{f()}catch{r=true}ok(r,m)};
 const w=model(80000,'ordinary');Object.assign(w.opening,{'local:machine-hour':5,'local:material-unit':1,'remote:server-hour':6,'remote:operator-hour':3,'cash:cent':40});w.target={'local:service':1,'remote:service':4};
 const r=navigate(w,'VECTOR');ok(r.path.includes('publish')&&r.path.includes('instantiate')&&r.fulfilled['remote:service']===4,'cross-domain execution');
 ok(r.vector['local:design']===1&&r.vector['remote:design']===1,'copy preserves source');ok(r.vector['remote:server-hour']===2,'server time consumed independently');
 const held={...w,edges:w.edges.map(e=>({...e,allowed:false}))};ok(navigate(held,'VECTOR').fulfilled['remote:service']===0,'crossing refusal');
 ok(navigate({...w,opening:{...w.opening,'remote:server-hour':0}},'VECTOR').fulfilled['remote:service']===0,'no compute creation');
 ok(navigate({...w,opening:{...w.opening,'remote:operator-hour':0}},'VECTOR').fulfilled['remote:service']===0,'no labor creation');
 ok(r.vector['cash:cent']>=w.floor,'reserve floor');ok(JSON.stringify(r)===JSON.stringify(navigate(w,'VECTOR')),'determinism');
 const bridge=fruitCrossing(w,r);ok(bridge.issued.length===2&&bridge.native.claims.length===2,'native typed fruit');reject(()=>fruitCrossing(w,{...r,fulfilled:{'local:service':99}}),'tampered output');
 ok(bridge.authority==='none'&&!bridge.realSettlement,'no authority');
 const rows=[];for(const regime of ['ordinary','offline','scarce','rights-hold','weak-demand','expensive'])for(let seed=80000;seed<80048;seed++)for(const policy of ['DIRECT','GREEDY','VECTOR']){
  const x=navigate(model(seed,regime),policy);
  rows.push({regime,seed,policy,local:x.fulfilled['local:service'],remote:x.fulfilled['remote:service'],unmetLocal:x.unmet['local:service'],unmetRemote:x.unmet['remote:service'],cashSpent:x.cashSpent,crossed:x.path.includes('publish'),truncated:x.truncated});
 }
 const summary=['DIRECT','GREEDY','VECTOR'].map(policy=>{const a=rows.filter(x=>x.policy===policy),o={policy,runs:a.length};for(const k of ['local','remote','unmetLocal','unmetRemote','cashSpent'])o[k]=a.reduce((s,x)=>s+x[k],0);o.crossings=a.filter(x=>x.crossed).length;o.truncated=a.filter(x=>x.truncated).length;return o});
 const v=rows.filter(x=>x.policy==='VECTOR'),g=rows.filter(x=>x.policy==='GREEDY');ok(v.every((x,i)=>x.local+x.remote>=g[i].local+g[i].remote),'no loss versus greedy fixture');ok(rows.length===864,'matched runs');ok(v.filter(x=>['offline','rights-hold'].includes(x.regime)).every(x=>!x.crossed),'rights boundary');
 return {checks,worlds:288,executions:rows.length,summary,rows,example:r,bridge};
}
export {model,navigate,fruitCrossing,verify};
