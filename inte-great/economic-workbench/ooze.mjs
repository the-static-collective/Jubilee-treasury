import {createHash} from 'node:crypto';
import {canonical,call} from './engine.mjs';
import {workspace} from './workspace.mjs';
const sha=x=>'sha256:'+createHash('sha256').update(canonical(x)).digest('hex');
const need=(x,m)=>{if(!x)throw Error(m);};
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_.:-]{1,64}$/.test(x);
const exact=(x,ks)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===ks.length&&ks.every(k=>Object.hasOwn(x,k));
const seal=b=>({...b,fieldId:sha(b)});
const type=x=>x.resource+'/'+x.unit;
const sort=xs=>[...xs].sort();
const MAX_PROBES=12;
// One developmental medium; no prescribed building, enterprise, style, or endpoint.
// Synthetic stock is not ownership, the protected floor is a planning exclusion,
// and every transformation is a declared hypothesis, not a physical permission.
function validate(s){
 need(exact(s,['place','conditions','fixture','protectedLots','protectedGoals','hypotheses']),'Expected a local field with explicit protections and hypotheses');
 need(id(s.place)&&Array.isArray(s.conditions)&&s.conditions.length<=24&&s.conditions.every(c=>exact(c,['id','statement','sourceRef'])&&id(c.id)&&typeof c.statement==='string'&&c.statement.length>0&&c.statement.length<=400&&typeof c.sourceRef==='string'&&c.sourceRef.length>0&&c.sourceRef.length<=180),'Invalid local conditions');
 need(new Set(s.conditions.map(c=>c.id)).size===s.conditions.length,'Duplicate condition');
 const f=s.fixture;need(f?.label==='SYNTHETIC_ONLY'&&f.towns?.length===1&&f.towns[0]===s.place&&Array.isArray(f.inventory)&&Array.isArray(f.recipes)&&Array.isArray(f.goals)&&f.goals.length<=11,'Single-place synthetic fixture required; one goal slot reserved for probing');
 need(Array.isArray(s.protectedLots)&&s.protectedLots.length<=60&&Array.isArray(s.protectedGoals)&&s.protectedGoals.length<=11&&Array.isArray(s.hypotheses)&&s.hypotheses.length<=10,'Protection or hypothesis bounds');
 const lots=new Map(f.inventory.map(x=>[x.id,x])),goals=new Set(f.goals.map(x=>x.id)),recipes=new Set(f.recipes.map(x=>x.id));
 need(lots.size===f.inventory.length&&goals.size===f.goals.length&&recipes.size===f.recipes.length,'Duplicate local identities');
 const seen=new Set();
 for(const p of s.protectedLots){need(exact(p,['lotId','quantity','reason'])&&lots.has(p.lotId)&&!seen.has(p.lotId)&&Number.isSafeInteger(p.quantity)&&p.quantity>0&&p.quantity<=lots.get(p.lotId).quantity&&typeof p.reason==='string'&&p.reason.length>0&&p.reason.length<=240,'Invalid protected floor');seen.add(p.lotId);}
 need(new Set(s.protectedGoals).size===s.protectedGoals.length&&s.protectedGoals.every(g=>goals.has(g)),'Unknown protected goal');
 const hypotheses=new Set();
 for(const h of s.hypotheses){need(exact(h,['recipeId','sourceRef','question','falsifier'])&&recipes.has(h.recipeId)&&!hypotheses.has(h.recipeId)&&['sourceRef','question','falsifier'].every(k=>typeof h[k]==='string'&&h[k].length>0&&h[k].length<=400),'Every recipe needs a unique attributable hypothesis');hypotheses.add(h.recipeId);}
 need(hypotheses.size===recipes.size,'Missing transformation hypothesis');
 need(Buffer.byteLength(canonical(s))<=200000,'Field budget exceeded');
}
function planning(s){
 const floor=new Map(s.protectedLots.map(p=>[p.lotId,p.quantity]));
 return {...structuredClone(s.fixture),inventory:s.fixture.inventory.map(x=>({...x,quantity:x.quantity-(floor.get(x.id)??0)})).filter(x=>x.quantity>0)};
}
const plan=async f=>{
 const r=await call('production_plan',{fixture:f,maxDepth:6,maxNodes:20000});
 need(r.status==='COMPUTED','Native UNFUTURES '+r.status+': '+r.error);
 return r;
};
export async function explore(spec){
 validate(spec);const f=planning(spec),baseline=await plan(f);
 const protectedLost=spec.protectedGoals.filter(g=>!baseline.result.result.goalIds.includes(g));
 // Enumerate locally declared output types without asking for a predetermined final form.
 const types=new Map();
 for(const recipe of f.recipes)for(const o of recipe.outputs)if(!types.has(type(o)))types.set(type(o),{resource:o.resource,unit:o.unit,quantity:1});
 const probes=[],unexamined=[];let n=0;
 for(const [k,output] of [...types.entries()].sort(([a],[b])=>a.localeCompare(b))){
  if(n>=MAX_PROBES){unexamined.push(k);continue;}n++;
  const probeId='ooze-probe-'+n;need(!f.goals.some(g=>g.id===probeId),'Reserved probe ID');
  const variant={...f,goals:[...f.goals,{id:probeId,town:spec.place,requester:'synthetic-exploration',priority:1,requirements:[output]}]};
  const receipt=await plan(variant),result=receipt.result.result;
  const lost=baseline.result.result.goalIds.filter(g=>!result.goalIds.includes(g));
  const blocked=spec.protectedGoals.filter(g=>!result.goalIds.includes(g));
  const goal=receipt.result.proposal.goals.find(g=>g.goalId===probeId);
  const derived=!!goal&&goal.allocations.some(a=>a.producedBy);
  const recipeIds=sort(receipt.result.proposal.steps.map(s=>s.recipeId));
  probes.push({output,receiptId:receipt.receiptId,goalReachable:!!goal,derivedOutput:derived,recipeIds,displacedBaselineGoals:lost,protectedGoalsNotMet:blocked,
   status:blocked.length?'HOLD_PROTECTED_GOAL':lost.length?'HOLD_COMPETING_GOAL':derived?'CANDIDATE_FORM':goal?'ALREADY_AVAILABLE':'HOLD_UNREACHABLE',
   hypothesisRefs:spec.hypotheses.filter(h=>recipeIds.includes(h.recipeId)),proposedPlan:receipt.result.proposal});
 }
 return seal({schema:'jubilee.ooze.field/v1',mode:'SYNTHETIC_RESEARCH',authority:'none',place:spec.place,sourceSpecId:sha(spec),conditions:spec.conditions,protectedLots:spec.protectedLots,protectedGoals:spec.protectedGoals,protectedGoalsNotMetAtBaseline:protectedLost,
 baseline:{receiptId:baseline.receiptId,result:baseline.result.result},probes,unexamined,searchPolicy:'NATIVE_BOUNDED_GOAL_PROBE; NOT EXHAUSTIVE FORM DISCOVERY',actualStockCreated:0,actualDisplacementMeasured:null,actualCurrencyIssued:0,disposition:'HOLD',
 nonClaims:['No physical work, occupancy, property rights or human consent verified','No new recipe invented by the planner; open-ended locally authored hypotheses can be added','Probe alternatives compete for the same resources and may not be added','Protected floors are excluded only from this scenario, not legally protected']});
}
export async function compare({left,right}){
 // Independently recompile each field; never import one place's stock into another.
 const a=await explore(left),b=await explore(right);
 const forms=x=>new Set(x.probes.filter(p=>p.status==='CANDIDATE_FORM').map(p=>type(p.output)));
 const x=forms(a),y=forms(b);
 return {schema:'jubilee.ooze.differentiation/v1',left:a,right:b,common:sort([...x].filter(k=>y.has(k))),onlyLeft:sort([...x].filter(k=>!y.has(k))),onlyRight:sort([...y].filter(k=>!x.has(k))),authority:'none',actualDisplacementMeasured:null,notice:'Difference in synthetic reachable output types, not evidence of cultural diversity or anti-displacement success.'};
}
export async function preserve({spec,confirm},store=workspace()){
 need(confirm===true,'Explicit local preservation required');
 const field=await explore(spec);
 return store.save('ooze',{spec,field},'Ooze / '+spec.place);
}
export async function reenter({recordId},store=workspace()){
 const r=store.read(recordId);need(r.body.kind==='ooze','Expected field record');
 const fresh=await explore(r.body.value.spec);need(canonical(fresh)===canonical(r.body.value.field),'Field replay mismatch');
 return {recordId,spec:r.body.value.spec,field:fresh};
}
export function fixtures(){
 const make=(place,stocks)=>{
 const io=(resource,unit='slot',quantity=1)=>({resource,unit,quantity});
 const recipe=(id,inputs,outputs)=>({id,town:place,inputs,outputs,steward:'maker-'+id,reviewer:'reviewer-'+id});
 const recipes=[
 recipe('warmth',[io('shelter'),io('heat')],[io('safe-room')]),
 recipe('repair',[io('tools'),io('spare-parts'),io('time')],[io('repair-session')]),
 recipe('audio',[io('power'),io('recorder'),io('time')],[io('field-recording')]),
 recipe('map',[io('field-recording'),io('paper')],[io('listening-map')]),
 recipe('repair-story',[io('repair-session'),io('paper')],[io('repair-story')])];
 return {place,conditions:[{id:'local-ecology',statement:'Invented local conditions for a differentiation control, not actual property evidence.',sourceRef:'synthetic-fixture'}],fixture:{label:'SYNTHETIC_ONLY',towns:[place],
 inventory:stocks.map(([resource,quantity])=>({id:'lot-'+resource,town:place,owner:'local-'+resource,...io(resource,'slot',quantity)})),recipes,
 goals:[{id:'existing-warmth',town:place,requester:'existing-resident',priority:10,requirements:[io('safe-room')]}]},protectedLots:[{lotId:'lot-time',quantity:1,reason:'Existing participant rest time is excluded from speculative production'}],protectedGoals:['existing-warmth'],hypotheses:recipes.map(r=>({recipeId:r.id,sourceRef:'synthetic-fixture',question:'Could this typed combination produce '+r.outputs[0].resource+'?',falsifier:'Missing input, failed local verification, or displaced existing need'}))};
 };
 return {left:make('Waseca-fixture',[['shelter',1],['heat',1],['tools',1],['spare-parts',1],['time',2],['paper',1]]),right:make('Mirage-fixture',[['shelter',1],['heat',1],['power',1],['recorder',1],['time',2],['paper',1]])};
}
