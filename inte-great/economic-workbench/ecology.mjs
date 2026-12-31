import {createHash} from 'node:crypto';
import {canonical} from './engine.mjs';
const hash=x=>'sha256:'+createHash('sha256').update(canonical(x)).digest('hex');
// Navigation vocabulary, not a global ledger or stock register.
// Each edge is an AND-hyperedge. Type reachability is not quantity, permission or execution.
const edges=[
 ['tender','puddle_plan',['reported-balances','merchant-terms'],['tender-candidate'],'Jubilee Treasury','native'],
 ['backing','penny_rehearse',[],['backed-claim-rehearsal'],'Jubilee Treasury','native'],
 ['reserve','reserve_replay',['external-intake-events'],['reserve-projection'],'Jubilee Treasury','native'],
 ['agreement','concord_plan',['offer-cards'],['agreement-candidates'],'CONCORD','native'],
 ['production','production_plan',['production-fixture'],['production-plan'],'UNFUTURES','native'],
 ['harvest','production_harvest',['production-fixture'],['capacity-candidates'],'UNFUTURES','native'],
 ['brief','capability_brief',['production-fixture','selected-candidate-id'],['method-brief'],'GRAFT / Jubilee','native'],
 ['nursery','nursery_rehearse',[],['native-artifact-receipt'],'GRAFT / Jubilee','native'],
 ['plant','nursery_plant',['native-artifact-receipt','explicit-save-consent'],['held-artifact'],'Productive Nursery','native'],
 ['fabricate','carpstem_build',['typed-program','independent-examples','fabrication-opt-in'],['instrument-carrier'],'Static OS','native'],
 ['inherit','carrier_descend',['instrument-carrier','typed-program','independent-examples','fabrication-opt-in'],['descendant-carrier'],'Static OS','native'],
 ['offer','carpollination_offer',['held-nursery-record','settlement-alias'],['capability-offer'],'Carpollination','native'],
 ['export','carpollination_export',['capability-offer','held-nursery-record','destination-alias'],['transfer-packet'],'Carpollination','native'],
 ['receive','carpollination_receive',['transfer-packet','destination-alias'],['received-held-assets'],'Carpollination','native'],
 ['photosynthesis','photosynthesis_replay',['held-artifact','reserve-events','distribution-terms'],['access-replay','delivered-digital-bytes'],'NuCARP / Jubilee','native'],
 ['metabolism','metabolism_run',['held-artifact','transform-sequence'],['descendant-artifact'],'GRAFT / Jubilee','native'],
 ['culture-return','culture_metabolism',['held-artifact','transform-sequence','culture-runtime-opt-in'],['printable-comic','field-guide','editorial-hold','signed-crossing','method-candidate','attention-record'],'CANNON / eleven donor organs','native'],
 ['observe','ggc_observe',['production-fixture','settlement-alias'],['capacity-cut'],'GGC','native'],
 ['compare','ggc_compare',['two-comparable-cuts'],['growth-observation'],'GGC','native'],
 ['physical-use',null,['production-plan','physical-stock','owner-consent','independent-field-witness'],['physical-output'],'Mattercraft / local steward','unresolved'],
 ['admit-method',null,['method-candidate','owner-review','independent-method-test'],['admitted-method'],'GRAFT / local owner','unresolved'],
 ['publish',null,['editorial-hold','authenticated-rights','editorial-approval'],['public-edition'],'lemonPRESS','unresolved'],
 ['reinvest',null,['physical-output','actual-delivery','owner-consent'],['external-intake-events'],'THE BELT / local owner','unresolved']
].map(([id,tool,requires,produces,owner,state])=>({id,tool,requires,produces,owner,state}));
export function atlas(tools){
 const registry=new Map(tools.map(t=>[t.name,t]));
 const transformations=edges.map(e=>({...e,state:e.tool&&registry.has(e.tool)?'REGISTERED_RESEARCH_TOOL':e.tool?'MISSING_TOOL':'UNRESOLVED_CONTRACT',inputSchema:e.tool?registry.get(e.tool)?.inputSchema??null:null,authority:'none'}));
 return {schema:'jubilee.ecology.atlas/v1',types:[...new Set(edges.flatMap(e=>[...e.requires,...e.produces]))].sort(),transformations,authority:'none',notice:'Types are navigation hints, not validated values. Registered does not mean donor available or executed.'};
}
export function routes({available,goal,maxDepth=5},tools){
 const a=atlas(tools),types=new Set(a.types);
 if(!Array.isArray(available)||available.length>40||new Set(available).size!==available.length||!available.every(x=>types.has(x))||!types.has(goal)||!Number.isInteger(maxDepth)||maxDepth<0||maxDepth>8)throw Error('Invalid typed navigation query');
 // Search finite type states, never spend stocks or infer that one token satisfies two quantities.
 const queue=[{have:new Set(available),path:[]}],seen=new Set([JSON.stringify([...available].sort())]),results=[];let explored=0;
 while(queue.length&&explored<2000&&results.length<5){
  const q=queue.shift();explored++;
  if(q.have.has(goal)){results.push({steps:q.path,disposition:'HOLD',argumentsBound:false});continue;}
  if(q.path.length>=maxDepth)continue;
  for(const e of a.transformations){
   if(e.state!=='REGISTERED_RESEARCH_TOOL'||!e.requires.every(x=>q.have.has(x))||e.produces.every(x=>q.have.has(x)))continue;
   const have=new Set([...q.have,...e.produces]),k=JSON.stringify([...have].sort());
   if(seen.has(k))continue;seen.add(k);queue.push({have,path:[...q.path,{id:e.id,tool:e.tool,requires:e.requires,produces:e.produces}]});
  }
 }
 const direct=a.transformations.filter(e=>e.produces.includes(goal)).map(e=>({id:e.id,tool:e.tool,state:e.state,missingFromInitialTypes:e.requires.filter(x=>!available.includes(x))}));
 const body={schema:'jubilee.ecology.routes/v1',available,goal,maxDepth,routes:results,goalProducers:direct,explored,searchTruncated:queue.length>0,authority:'none',actualExecution:false,disposition:'HOLD',notice:'Type paths only; bind actual arguments, inspect donor availability and owner gates before invoking. Alternatives are not additive.'};
 return {...body,queryId:hash(body)};
}
