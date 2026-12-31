import {createHash} from 'node:crypto';
import {canonical} from './engine.mjs';
import {explore} from './ooze.mjs';
import {workspace} from './workspace.mjs';
const hash=x=>'sha256:'+createHash('sha256').update(canonical(x)).digest('hex');
const ok=(v,m)=>{if(!v)throw Error(m);};
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const txt=(x,n=400)=>typeof x==='string'&&x.trim().length>0&&x.length<=n;
const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const seal=(schema,body)=>{const v={schema,mode:'SYNTHETIC_RESEARCH',authority:'none',...body};return {...v,cutId:hash(v)};};
// Natural language stays intact. Interpretations are supplied by a human or AI,
// never silently elevated to facts, consent, ownership or executable instructions.
export function intake({text,sourceRef,readings}){
 ok(txt(text,16000)&&txt(sourceRef,180)&&Array.isArray(readings)&&readings.length<=24,'Bounded language specimen and readings required');
 const seen=new Set();
 for(const r of readings){
 ok(exact(r,['id','start','end','quote','kind','interpretation','question','falsifier'])&&id(r.id)&&!seen.has(r.id)&&Number.isInteger(r.start)&&Number.isInteger(r.end)&&r.start>=0&&r.end>r.start&&r.end<=text.length&&text.slice(r.start,r.end)===r.quote&&['observation','proposal','memory','analogy','uncertainty','preference'].includes(r.kind)&&txt(r.interpretation)&&txt(r.question)&&txt(r.falsifier),'Reading must cite an exact source span and remain falsifiable');
 seen.add(r.id);
 }
 return seal('jubilee.ooze.language/v1',{text,sourceRef,readings,disposition:'HOLD',interpretationOrigin:'CALLER_SUPPLIED',factsVerified:false,consentInferred:false});
}
function verifyIntake(v){
 ok(v?.schema==='jubilee.ooze.language/v1','Expected language cut');
 const fresh=intake({text:v.text,sourceRef:v.sourceRef,readings:v.readings});
 ok(canonical(fresh)===canonical(v),'Language cut mismatch');return fresh;
}
const forms=f=>f.probes.filter(p=>p.status==='CANDIDATE_FORM').map(p=>p.output.resource+'/'+p.output.unit).sort();
// A new hypothesis may add a recipe, but cannot add convenient fictional stock,
// change goals, or relax protection to manufacture its own positive result.
export async function trial({spec,language,readingId,recipe,hypothesis}){
 const l=verifyIntake(language);
 ok(l.readings.some(r=>r.id===readingId&&r.kind==='proposal'),'Select a proposal reading');
 ok(recipe&&id(recipe.id)&&recipe.town===spec.place&&!spec.fixture.recipes.some(r=>r.id===recipe.id),'Novel local recipe required');
 ok(hypothesis&&hypothesis.recipeId===recipe.id&&hypothesis.sourceRef===l.cutId&&txt(hypothesis.question)&&txt(hypothesis.falsifier),'Hypothesis must reference language cut');
 const control=await explore(spec);
 const variant=structuredClone(spec);variant.fixture.recipes.push(recipe);variant.hypotheses.push(hypothesis);
 const experiment=await explore(variant);
 const a=forms(control),b=forms(experiment),gained=b.filter(x=>!a.includes(x)),lost=a.filter(x=>!b.includes(x));
 const direct=experiment.probes.filter(p=>p.status==='CANDIDATE_FORM'&&p.recipeIds.includes(recipe.id)&&gained.includes(p.output.resource+'/'+p.output.unit));
 const supported=direct.length>0&&lost.length===0&&control.protectedGoalsNotMetAtBaseline.length===0&&experiment.protectedGoalsNotMetAtBaseline.length===0;
 return seal('jubilee.ooze.hypothesis/v1',{languageId:l.cutId,readingId,control,experiment,gained,lost,recipe,variant,verdict:supported?'SUPPORTS_BOUNDED_REACHABILITY':'HOLD_OR_REFUSED',actualRecipeAdmitted:false,actualPhysicalOutput:0,disposition:'HOLD',notice:'No proof of novelty, feasibility or local permission. Independent native planning controls only; suitable for a later GRAFT method-development request.'});
}
// A rotation is a set of proposed independent host sessions, not an assumed
// right to use a church or a merged calendar. Protected host days never allocate.
export function rotation({days,hosts,requireAccess=true}){
 ok(Array.isArray(days)&&days.length>=1&&days.length<=14&&days.every(id)&&new Set(days).size===days.length&&Array.isArray(hosts)&&hosts.length<=30&&typeof requireAccess==='boolean','Invalid rotation bounds');
 const seen=new Set();
 for(const h of hosts){
 ok(exact(h,['id','available','protected','status','accessible','capacity','offerings'])&&id(h.id)&&!seen.has(h.id)&&['candidate','fixture-consented','withdrawn'].includes(h.status)&&typeof h.accessible==='boolean'&&Number.isSafeInteger(h.capacity)&&h.capacity>=0&&h.capacity<=10000&&['available','protected','offerings'].every(k=>Array.isArray(h[k])&&h[k].length<=30&&h[k].every(id)&&new Set(h[k]).size===h[k].length),'Invalid host declaration');
 ok([...h.available,...h.protected].every(d=>days.includes(d)),'Host date outside scope');seen.add(h.id);
 }
 // Bipartite matching: each host at most once per cycle. Maximize covered days
 // without treating pending invitations as consent.
 const eligible=day=>hosts.filter(h=>h.status==='fixture-consented'&&h.capacity>0&&(!requireAccess||h.accessible)&&h.available.includes(day)&&!h.protected.includes(day)).sort((a,b)=>a.id.localeCompare(b.id));
 const match=new Map();
 function assign(day,visited){
 for(const h of eligible(day)){if(visited.has(h.id))continue;visited.add(h.id);
 if(!match.has(h.id)||assign(match.get(h.id),visited)){match.set(h.id,day);return true;}}
 return false;
 }
 for(const day of days)assign(day,new Set());
 const schedule=days.map(day=>{const h=hosts.find(h=>match.get(h.id)===day);return h?{day,host:h.id,capacity:h.capacity,offerings:h.offerings,status:'SYNTHETIC_SLOT'}:{day,host:null,status:'HOLD_UNCOVERED'};});
 return seal('jubilee.ooze.rotation/v1',{days,schedule,coveredDays:match.size,uncoveredDays:schedule.filter(x=>!x.host).map(x=>x.day),candidateHosts:hosts.filter(h=>h.status==='candidate').map(h=>h.id),actualBookings:0,actualHostConsentVerified:false,disposition:'HOLD',notice:'Each host is independent; protected worship/program days excluded. No real schedule or invitation sent.'});
}
export async function preserve({text,sourceRef,readings,confirm},store=workspace()){
 ok(confirm===true,'Explicit local save required');const v=intake({text,sourceRef,readings});
 return store.save('ooze-language',v,'OOZE language specimen');
}
export function fixtures(){
 const text='Perhaps a specialized West Bank and an open East Bank. Before property, rotate a shared gathering among independently consenting churches.';
 const phrases=['specialized West Bank','open East Bank','rotate a shared gathering'];
 const language=intake({text,sourceRef:'synthetic-paraphrase',readings:phrases.map((quote,i)=>({id:'idea-'+i,start:text.indexOf(quote),end:text.indexOf(quote)+quote.length,quote,kind:'proposal',interpretation:['Specialized workshop node','Public participation node','Distributed host rotation'][i],question:'Could this form emerge from local conditions?',falsifier:'Missing resources, displacement or host refusal'}))});
 const io=(resource)=>({resource,unit:'slot',quantity:1});
 const make=(place,stocks)=>{
 const recipe=(id,inputs,outputs)=>({id,town:place,inputs:inputs.map(io),outputs:outputs.map(io),steward:'maker-'+id,reviewer:'reviewer-'+id});
 const recipes=[recipe('care',['heat','shelter'],['existing-care']),recipe('specialize',['tools','mentor-time'],['skill-session']),recipe('gather',['tables','host-time'],['public-table'])];
 return {place,conditions:[{id:'proposal',statement:'Synthetic local conditions; not a property assessment.',sourceRef:language.cutId}],fixture:{label:'SYNTHETIC_ONLY',towns:[place],inventory:stocks.map(resource=>({id:'lot-'+resource,town:place,owner:'fictional-'+resource,...io(resource)})),recipes,goals:[{id:'care',town:place,requester:'existing-participant',priority:10,requirements:[io('existing-care')]}]},protectedLots:[],protectedGoals:['care'],hypotheses:recipes.map(r=>({recipeId:r.id,sourceRef:language.cutId,question:'Could this transformation work?',falsifier:'Unavailable input or displaced need'}))};
 };
 const west=make('West-Bank-fixture',['heat','shelter','tools','mentor-time','paper']);
 const east=make('East-Bank-fixture',['heat','shelter','tables','host-time','paper']);
 const candidate={id:'skill-story',town:west.place,inputs:[io('skill-session'),io('paper')],outputs:[io('open-method')],steward:'maker-story',reviewer:'reviewer-story'};
 const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
 const hosts=days.map((day,i)=>({id:'fictional-church-'+(i+1),available:[day],protected:i===6?[day]:[],status:i===4?'candidate':'fixture-consented',accessible:true,capacity:20,offerings:['shared-table']}));
 return {language,west,east,trial:{spec:west,language,readingId:'idea-0',recipe:candidate,hypothesis:{recipeId:candidate.id,sourceRef:language.cutId,question:'Can a specialized skill session become an open method?',falsifier:'No new reachable form or any protected need displaced'}},rotation:{days,hosts}};
}
