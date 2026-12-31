import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
const HERE=dirname(fileURLToPath(import.meta.url)), ROOT=resolve(HERE,'../..');
const TREASURY='66837f2f50f8084ed23f6bb1b0676f696e15e9a2';
const GRAFT='b89f737490cea77869e18b85602b33f06a4e51c9';
const WEBZ='3720a970df15e1a955c129c73bbc37cea6685028';
const github=(r,sha,path)=>'https://github.com/the-static-collective/'+r+'/blob/'+sha+'/'+path;
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const sha=x=>createHash('sha256').update(x).digest('hex');
function checkJSON(x,depth=0){
 if(depth>40)throw Error('Input nesting limit');
 if(x===null||typeof x==='string'||typeof x==='boolean'||(typeof x==='number'&&Number.isFinite(x)))return;
 if(Array.isArray(x)){for(const v of x)checkJSON(v,depth+1);return;}
 if(!object(x))throw Error('JSON values only');
 for(const [k,v] of Object.entries(x)){if(['__proto__','constructor','prototype'].includes(k))throw Error('Unsafe key');checkJSON(v,depth+1);}
}
export function canonical(x){checkJSON(x);const encode=v=>Array.isArray(v)?'['+v.map(encode).join(',')+']':object(v)?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+encode(v[k])).join(',')+'}':JSON.stringify(v);return encode(x);}
const bounded=(x,max=262144)=>{const s=canonical(x);if(Buffer.byteLength(s)>max)throw Error('JSON size limit');return x;};
const git=(root,args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8',timeout:10000,stdio:['ignore','pipe','pipe']}).trim();
class Unavailable extends Error{}
function guardLocal(){
 try{git(ROOT,['rev-parse','--verify',TREASURY+'^{commit}']);
 const status=git(ROOT,['status','--porcelain','--untracked-files=all','--','labs','ops','inte-great/run.mjs']);
 if(status||git(ROOT,['diff','--name-only',TREASURY,'--','labs','ops','inte-great/run.mjs']))throw Error('native source changed');
 }catch(e){throw new Unavailable('Treasury native source differs from pinned cut or Git history missing: '+e.message);}
}
function donor(env,pin){
 const p=process.env[env];if(!p)throw new Unavailable('Set '+env+' to a trusted full donor checkout at '+pin);
 const root=resolve(p);
 try{if(git(root,['rev-parse','HEAD'])!==pin||git(root,['status','--porcelain','--untracked-files=all']))throw Error('wrong head or dirty checkout');}
 catch(e){throw new Unavailable(env+': '+e.message);}
 return root;
}
const native=async(root,path)=>import(pathToFileURL(resolve(root,path)).href);
const local=async path=>{guardLocal();return native(ROOT,path);};
const graft=async()=>native(donor('ECON_GRAFT',GRAFT),'unfutures/generator.mjs');
const webz=async()=>native(donor('ECON_WEBZ',WEBZ),'bridge/harmony/craft-economy.mjs');
const blank={type:'object',properties:{},additionalProperties:false};
const objSchema=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false});
const jsonObject={type:'object'};
const source=(repo,commit,path)=>({repo,commit,path,url:github(repo,commit,path)});
const t=path=>source('Jubilee-treasury',TREASURY,path);
const g=path=>source('GRAFT',GRAFT,path);
const w=path=>source('webZ',WEBZ,path);
// Independent scenarios, never additive portfolios. A harvest is a proposal, not inventory.
async function compareProduction(a){
 if(!Array.isArray(a.variants)||a.variants.length<2||a.variants.length>4)throw Error('Supply 2-4 independent variants');
 const m=await graft(),seen=new Set(),variants=[];
 for(const v of a.variants){
  if(!object(v)||Object.keys(v).some(k=>!['id','fixture'].includes(k))||!id(v.id)||seen.has(v.id)||!object(v.fixture))throw Error('Invalid variant');
  seen.add(v.id);
  const compiled=m.compilePossibilities(v.fixture,{maxDepth:a.maxDepth??6,maxNodes:a.maxNodes??20000});
  variants.push({id:v.id,baseline:compiled.baseline,result:compiled.result,proposal:compiled.proposal,search:compiled.search});
 }
 return {schema:'jubilee.production-comparison/v1',mode:'SYNTHETIC_RESEARCH',alternativesNotAdditive:true,variants,
  deltas:variants.slice(1).map(v=>({id:v.id,relativeTo:variants[0].id,proposedGoalCountDelta:v.result.goalCount-variants[0].result.goalCount,addedGoals:v.result.goalIds.filter(x=>!variants[0].result.goalIds.includes(x)),lostGoals:variants[0].result.goalIds.filter(x=>!v.result.goalIds.includes(x))})),actualProduced:0};
}
async function harvestProduction(a){
 const m=await graft(),fixture=a.fixture??m.makeGenerativeFixture();
 const compiled=m.compilePossibilities(fixture,{maxDepth:a.maxDepth??6,maxNodes:a.maxNodes??20000});
 const p=compiled.proposal;
 const unmet=fixture.goals.filter(g=>p.unmet.includes(g.id)).map(g=>{
  const need=g.requirements[0];
  const recipes=fixture.recipes.filter(r=>r.town===g.town&&r.outputs.some(o=>o.resource===need.resource&&o.unit===need.unit));
  const unallocated=p.remainingStock.reduce((n,l)=>n+(l.town===g.town&&l.resource===need.resource&&l.unit===need.unit?l.quantity:0),0);
  return {goalId:g.id,requirement:need,town:g.town,alternativeStockBeforeGoalAllocation:unallocated,existingRecipeIds:recipes.map(r=>r.id),question:recipes.length?'Which prerequisite, competing allocation or production method could unlock this goal?':'Which bounded production method could yield this typed resource?',disposition:'HOLD'};
 });
 return {schema:'jubilee.production-harvest/v1',mode:'SYNTHETIC_RESEARCH',sourceFixtureHash:sha(canonical(fixture)),planHash:sha(canonical(compiled)),proposedGoals:compiled.result.goalIds,unmet,terminalCandidates:m.shadowOffersForReactor(compiled),
  capabilityCandidates:unmet.map(u=>({id:'candidate-'+u.goalId,desiredOutput:u.requirement,town:u.town,existingRecipeIds:u.existingRecipeIds,question:u.question,requiredEvidence:['explicit inputs and units','finite resource availability','independent reviewer','control and falsifier','owner admission'],authority:'none',status:'HOLD'})),
  actualProduced:0,actualInventoryAdded:0,actualCapabilitiesAdmitted:0};
}
const tools=[
 {name:'treasury_rehearse',description:'Run the original INTE-GREAT five-engine synthetic rehearsal (ANGEL, ANCHOR, QUESTION, CONCORD, EXODUS).',inputSchema:blank,example:{},sources:[t('inte-great/run.mjs')],call:async()=>{const m=await local('inte-great/run.mjs');return m.run();}},
 {name:'concord_fixture',description:'Return native editable CONCORD agreement cards. All actors and offers must remain fictional.',inputSchema:blank,example:{},sources:[t('labs/penny-puddle-014/composer.mjs')],call:async()=>{const m=await local('labs/penny-puddle-014/composer.mjs');return m.makeAgreementFixture();}},
 {name:'concord_plan',description:'Find conditional multilateral agreements from first-person offer cards. Never a binding agreement.',inputSchema:objSchema({fixture:jsonObject}),example:{},sources:[t('labs/penny-puddle-014/composer.mjs')],call:async a=>{const m=await local('labs/penny-puddle-014/composer.mjs');return m.synthesizeAgreements(a.fixture??m.makeAgreementFixture());}},
 {name:'angel_rehearse',description:'Run native gift-forward and replenishment conservation example, fictional money only.',inputSchema:blank,example:{},sources:[t('labs/penny-puddle-008/demo.mjs')],call:async()=>{const m=await local('labs/penny-puddle-008/demo.mjs');return m.runAngelCycle();}},
 {name:'production_fixture',description:'Get editable native UNFUTURES inventory, typed recipes and goals. Requires pinned GRAFT checkout.',inputSchema:blank,example:{},sources:[g('unfutures/generator.mjs')],call:async()=>{const m=await graft();return m.makeGenerativeFixture();}},
 {name:'production_plan',description:'Native bounded recursive production planning. Explicit units, locations, stock, recipes and goal priorities; returns proposed output, not stock.',inputSchema:objSchema({fixture:jsonObject,maxDepth:{type:'integer',minimum:0,maximum:8},maxNodes:{type:'integer',minimum:10,maximum:100000}}),example:{maxDepth:6,maxNodes:20000},sources:[g('unfutures/generator.mjs')],call:async a=>{const m=await graft();return m.compilePossibilities(a.fixture??m.makeGenerativeFixture(),{maxDepth:a.maxDepth??6,maxNodes:a.maxNodes??20000});}},
 {name:'production_shadow',description:'Project only terminal hypothetical output from a native production plan; conflicting goal reservations stay explicit. Never stock.',inputSchema:objSchema({fixture:jsonObject,maxDepth:{type:'integer',minimum:0,maximum:8},maxNodes:{type:'integer',minimum:10,maximum:100000}}),example:{},sources:[g('unfutures/generator.mjs')],call:async a=>{const m=await graft();return m.shadowOffersForReactor(m.compilePossibilities(a.fixture??m.makeGenerativeFixture(),{maxDepth:a.maxDepth??6,maxNodes:a.maxNodes??20000}));}},
 {name:'production_compare',description:'Compare 2-4 independent hypothetical economies under the same search bounds; never sum competing outputs.',inputSchema:objSchema({variants:{type:'array',items:jsonObject,minItems:2,maxItems:4},maxDepth:{type:'integer',minimum:0,maximum:8},maxNodes:{type:'integer',minimum:10,maximum:100000}},['variants']),example:{variants:[]},sources:[g('unfutures/generator.mjs')],call:compareProduction},
 {name:'production_harvest',description:'Recompute a scenario and return terminal proposed outputs, unmet goals and held capability-development questions. No inventory or capability admission.',inputSchema:objSchema({fixture:jsonObject,maxDepth:{type:'integer',minimum:0,maximum:8},maxNodes:{type:'integer',minimum:10,maximum:100000}}),example:{},sources:[g('unfutures/generator.mjs')],call:harvestProduction},
 {name:'matter_idea_compose',description:'Native Mattercraft/Ideacraft distinction: consumptive material and nonconsumptive creative descent. Does not create rights, inventory or currency.',inputSchema:objSchema({profileId:{type:'string'},topic:{type:'string',maxLength:240},claimedWood:{type:'integer'},observedWood:{type:'integer'},proposedBurn:{type:'integer'},expression:{type:'string'}}),example:{claimedWood:42,observedWood:39,proposedBurn:4,expression:'panels'},sources:[w('bridge/harmony/craft-economy.mjs')],call:async a=>(await webz()).composeMatterIdeaCraft(a)},
 {name:'matter_idea_verify',description:'Verify the native craft candidate hash; integrity only, not actual production or rights.',inputSchema:objSchema({candidate:jsonObject},['candidate']),example:{},sources:[w('bridge/harmony/craft-economy.mjs')],call:async a=>({valid:await (await webz()).verifyMatterIdeaCraft(a.candidate)})}
];
export function catalog(){return {schema:'jubilee.economic-workbench.catalog/v1',mode:'SYNTHETIC_RESEARCH',instruments:tools.map(({call,...x})=>({...x,requires:x.sources[0].repo==='GRAFT'?'ECON_GRAFT':x.sources[0].repo==='webZ'?'ECON_WEBZ':'Treasury checkout',authority:'none'})),threads:[
 {name:'PENNY / PUDDLE',kind:'conservation and circulation',state:'native research engines',source:t('labs/penny-puddle-008/README.md')},
 {name:'Mattercraft / Ideacraft',kind:'material and cultural transformation',state:'native proposal adapter',source:w('docs/HARMONY-MATTER-IDEA-CRAFT-004.md')},
 {name:'UNFUTURES',kind:'productive metabolism',state:'native planner adapter',source:g('docs/UNFUTURES-003.md')},
 {name:'HUM',kind:'participation and access',state:'native Android owner implementation located; adapter pending',source:{url:'https://github.com/the-static-collective/HUMKIN/blob/fix/android-030-api30-wallet-and-living-face/apps/android/app/src/main/java/org/abundent/humkinradio/HumEconomy.java'}},
 {name:'THE BELT',kind:'external boundary',state:'architectural source; settlement adapter pending',source:{url:'https://github.com/the-static-collective/the-daily-slice/blob/23c3d4bf7e4febb89919a3d54b6e8aaf3a764120/slices/2026/08/2026-08-24/the-belt.md'}},
 {name:'Full Measure / reLATTE / Culture Forge',kind:'witness, return and circulation',state:'existing native integration lineage; direct adapters pending',source:{url:'https://github.com/the-static-collective/CANNON/pull/44'}},
 {name:'CARPCOIN / NuCARP / CARPENZYME / GGC / LUMEN / LUX / Labor Writs / PHOENIX',kind:'historical currency and regeneration concepts',state:'contract recovery unresolved; no fabricated rules'},
 {name:'Quiet Ledger',kind:'optional confidentiality',state:'separate uncompiled FHE candidate; not invoked',source:{url:'https://github.com/the-static-collective/Jubilee-treasury/pull/94'}}
]};}
function validate(schema,a){
 if(!object(a))throw Error('Arguments must be an object');
 for(const k of Object.keys(a)){if(!Object.hasOwn(schema.properties,k))throw Error('Unknown input: '+k);const p=schema.properties[k],v=a[k];
 if(p.type==='object'&&!object(v)||p.type==='array'&&!Array.isArray(v)||p.type==='string'&&typeof v!=='string'||p.type==='integer'&&!Number.isSafeInteger(v))throw Error('Invalid input: '+k);
 if(p.minItems!==undefined&&v.length<p.minItems||p.maxItems!==undefined&&v.length>p.maxItems||p.minimum!==undefined&&v<p.minimum||p.maximum!==undefined&&v>p.maximum||p.maxLength!==undefined&&v.length>p.maxLength)throw Error('Input outside bounds: '+k);}
 for(const k of schema.required??[])if(!Object.hasOwn(a,k))throw Error('Missing input: '+k);
}
function receipt(body){return {...body,receiptId:'sha256:'+sha(canonical(body))};}
export function verify(r){try{const {receiptId,...body}=r;return typeof receiptId==='string'&&receiptId===receipt(body).receiptId;}catch{return false;}}
export async function call(name,args={}){
 const tool=tools.find(t=>t.name===name);let result=null,status='COMPUTED',error=null;
 let input;
 try{input=structuredClone(bounded(args));if(!tool)throw Error('Unknown instrument: '+name);validate(tool.inputSchema,input);
 result=await tool.call(input);bounded(result,1048576);
 }catch(e){status=e instanceof Unavailable?'UNAVAILABLE':'REFUSED';error=String(e.message).slice(0,500);result=null;if(input===undefined)input=null;}
 return receipt({schema:'jubilee.economic-workbench.receipt/v1',runtimeHash:sha(readFileSync(fileURLToPath(import.meta.url))),mode:'SYNTHETIC_RESEARCH',authority:'none',instrument:name,input,sources:tool?.sources??[],status,error,result});
}
function substitute(x,prior,depth=0){
 if(depth>40)throw Error('Reference depth limit');
 if(Array.isArray(x))return x.map(v=>substitute(v,prior,depth+1));
 if(!object(x))return x;
 if(Object.hasOwn(x,'$ref')){
 if(Object.keys(x).length!==1||typeof x.$ref!=='string')throw Error('Invalid reference');
 const [step,...path]=x.$ref.split('/');
 if(!prior.has(step))throw Error('Unknown or future step '+step);
 let v=prior.get(step).result;
 for(const k of path){if(!k||['__proto__','constructor','prototype'].includes(k)||v===null||typeof v!=='object'||!Object.hasOwn(v,k))throw Error('Missing result path');v=v[k];}
 return structuredClone(v);
 }
 return Object.fromEntries(Object.entries(x).map(([k,v])=>[k,substitute(v,prior,depth+1)]));
}
export async function workflow(spec){
 bounded(spec);if(!object(spec)||Object.keys(spec).some(k=>k!=='steps')||!Array.isArray(spec.steps)||spec.steps.length<1||spec.steps.length>8)throw Error('Expected 1-8 ordered steps');
 const prior=new Map(),steps=[];let status='COMPUTED',error=null;
 // validate all descriptors before executing any instrument
 const ids=new Set();for(const s of spec.steps){if(!object(s)||Object.keys(s).some(k=>!['id','tool','args'].includes(k))||!id(s.id)||ids.has(s.id)||!tools.some(t=>t.name===s.tool)||!object(s.args??{}))throw Error('Invalid workflow step');ids.add(s.id);}
 for(const s of spec.steps){
 try{const args=substitute(s.args??{},prior);const r=await call(s.tool,args);steps.push({id:s.id,receipt:r});prior.set(s.id,r);if(r.status!=='COMPUTED'){status=r.status;error='Stopped at '+s.id;break;}}
 catch(e){status='REFUSED';error=String(e.message).slice(0,500);break;}
 }
 return receipt({schema:'jubilee.economic-workbench.workflow/v1',mode:'SYNTHETIC_RESEARCH',authority:'none',input:spec,status,error,steps});
}
export const examples={craft:{steps:[{id:'craft',tool:'matter_idea_compose',args:{expression:'panels'}},{id:'verify',tool:'matter_idea_verify',args:{candidate:{$ref:'craft'}}}]},production:{steps:[{id:'fixture',tool:'production_fixture'},{id:'plan',tool:'production_plan',args:{fixture:{$ref:'fixture'}}},{id:'shadow',tool:'production_shadow',args:{fixture:{$ref:'fixture'}}}]},harvest:{steps:[{id:'fixture',tool:'production_fixture'},{id:'harvest',tool:'production_harvest',args:{fixture:{$ref:'fixture'}}}]},concord:{steps:[{id:'cards',tool:'concord_fixture'},{id:'plan',tool:'concord_plan',args:{fixture:{$ref:'cards'}}}]}};
