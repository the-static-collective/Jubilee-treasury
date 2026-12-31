import {canonical} from './engine.mjs';
import {readAsset} from './nursery.mjs';
import {workspace} from './workspace.mjs';
import {routes,atlas} from './ecology.mjs';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const key=x=>typeof x==='string'&&/^sha256:[a-f0-9]{64}$/.test(x);
const txt=x=>typeof x==='string'&&x.trim().length>0&&x.length<=240;
const need=(v,m)=>{if(!v)throw Error(m);};
const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const kinds=['resource','project','commitment','discovery','harvest','asset'];
const state=()=>({resources:[],projects:[],commitments:[],discoveries:[],harvests:[],assets:[]});
const plural={resource:'resources',project:'projects',commitment:'commitments',discovery:'discoveries',harvest:'harvests',asset:'assets'};
function apply(s,e){
 need(e&&id(e.id)&&kinds.includes(e.kind),'Invalid home event');
 const rows=s[plural[e.kind]];
 if(e.op==='remove'){need(exact(e,['id','kind','op','target'])&&id(e.target),'Invalid remove');const n=rows.findIndex(x=>x.id===e.target);need(n>=0,'Unknown entry');rows.splice(n,1);return;}
 need(e.op==='put'&&exact(e,['id','kind','op','entry'])&&e.entry&&id(e.entry.id),'Invalid put');
 const v=e.entry;
 if(e.kind==='resource')need(exact(v,['id','label','quantity','unit','source'])&&txt(v.label)&&Number.isSafeInteger(v.quantity)&&v.quantity>=0&&v.quantity<=100000000&&txt(v.unit)&&txt(v.source),'Invalid resource declaration');
 if(e.kind==='project')need(exact(v,['id','label','goal','status'])&&txt(v.label)&&txt(v.goal)&&['idea','active','held','complete'].includes(v.status),'Invalid project');
 if(e.kind==='commitment')need(exact(v,['id','label','status'])&&txt(v.label)&&['proposed','accepted-in-fixture','released'].includes(v.status),'Invalid commitment');
 if(['discovery','harvest'].includes(e.kind))need(exact(v,['id','label','recordId'])&&txt(v.label)&&key(v.recordId),'Expected local record reference');
 if(e.kind==='asset')need(exact(v,['id','recordId'])&&key(v.recordId),'Expected nursery record reference');
 const n=rows.findIndex(x=>x.id===v.id);if(n>=0)rows[n]=structuredClone(v);else rows.push(structuredClone(v));
 need(rows.length<=100,'Home category limit');
}
export function openHome({participant,settlement,role},store=workspace()){
 need(id(participant)&&id(settlement)&&['human','ai','cooperative'].includes(role),'Explicit synthetic participant, settlement and role required');
 const value={schema:'jubilee.home/v1',mode:'SYNTHETIC_RESEARCH',authority:'none',participant,settlement,role,parent:null,events:[],state:state()};
 return store.save('home',value,participant+' / '+settlement);
}
export function readHome(recordId,store=workspace()){
 need(key(recordId),'Invalid home record ID');
 const chain=[],seen=new Set();let current=recordId;
 while(current!==null){
  need(key(current)&&!seen.has(current)&&chain.length<100,'Invalid or excessive home ancestry');seen.add(current);
  const r=store.read(current),v=r.body.value;
  need(r.body.kind==='home'&&v.schema==='jubilee.home/v1'&&v.mode==='SYNTHETIC_RESEARCH'&&v.authority==='none'&&id(v.participant)&&id(v.settlement)&&['human','ai','cooperative'].includes(v.role)&&Array.isArray(v.events)&&v.events.length<=20,'Invalid home record');
  chain.push(r);current=v.parent;
 }
 const s=state(),events=new Set(),genesis=chain.at(-1).body.value;
 need(genesis.events.length===0,'Genesis cannot contain events');
 for(const r of chain.reverse()){
  const v=r.body.value;need(v.participant===genesis.participant&&v.settlement===genesis.settlement&&v.role===genesis.role,'Identity changed in ancestry');
  for(const e of v.events){need(!events.has(e.id),'Duplicate home event');events.add(e.id);apply(s,e);}
  need(canonical(s)===canonical(v.state),'Home replay mismatch');
 }
 return {recordId,home:chain.at(-1).body.value,ancestry:chain.map(r=>r.id),eventIds:[...events],identityAuthenticated:false};
}
export async function updateHome({recordId,events},store=workspace()){
 need(Array.isArray(events)&&events.length>=1&&events.length<=20,'Supply 1–20 explicit changes');
 const prev=readHome(recordId,store),s=structuredClone(prev.home.state),seen=new Set(prev.eventIds);
 need(prev.ancestry.length<100,'Home ancestry limit');
 for(const e of events){
  need(e&&!seen.has(e.id),'Duplicate home event');seen.add(e.id);apply(s,e);
  if(e.op==='put'&&e.kind==='asset')await readAsset(e.entry.recordId,store);
  if(e.op==='put'&&['discovery','harvest'].includes(e.kind))store.read(e.entry.recordId);
 }
 return store.save('home',{...prev.home,parent:recordId,events,state:s},prev.home.participant+' / '+prev.home.settlement);
}
export function listHomes(store=workspace()){
 const rows=[],refused=[];
 for(const r of store.list().filter(x=>x.kind==='home')){
  try{const h=readHome(r.id,store).home;rows.push({recordId:r.id,parent:h.parent,participant:h.participant,settlement:h.settlement,role:h.role});}catch(e){refused.push({recordId:r.id,error:String(e.message).slice(0,160)});}
 }
 const parents=new Set(rows.map(r=>r.parent));
 return {heads:rows.filter(r=>!parents.has(r.recordId)),refused,notice:'Observed local heads; competing branches preserved. No global current pointer or authenticated identity.'};
}
export async function navigateHome({recordId,goal,additionalTypes=[],maxDepth=5},tools,store=workspace()){
 const h=readHome(recordId,store),available=new Set(),references=[],unavailable=[];
 need(Array.isArray(additionalTypes)&&additionalTypes.length<=20,'Bounded declared types required');
 // No self-reported quantity or project is promoted to spendable stock.
 available.add('settlement-alias');
 for(const a of h.home.state.assets){
  try{const v=await readAsset(a.recordId,store);available.add('held-nursery-record');if(v.asset.kind==='artifact')available.add('held-artifact');if(v.asset.kind==='instrument')available.add('instrument-carrier');references.push({recordId:a.recordId,kind:v.asset.kind});}
  catch(e){unavailable.push({recordId:a.recordId,error:String(e.message).slice(0,160)});}
 }
 return {schema:'jubilee.home.navigation/v1',recordId,verifiedLocalReferences:references,unavailable,declaredAdditionalTypes:additionalTypes,route:routes({available:[...new Set([...available,...additionalTypes])],goal,maxDepth},tools),authority:'none',actualExecution:false};
}
