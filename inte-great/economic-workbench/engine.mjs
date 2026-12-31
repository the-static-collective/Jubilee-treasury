import {speciesCatalog,humPreview,crossingProposal} from './species.mjs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync,mkdtempSync,rmSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
const HERE=dirname(fileURLToPath(import.meta.url)), ROOT=resolve(HERE,'../..');
const TREASURY='66837f2f50f8084ed23f6bb1b0676f696e15e9a2';
const GRAFT='b89f737490cea77869e18b85602b33f06a4e51c9';
const PENNY='a36777cb87bcfb6b7706b910ba18c4c4b24c73a3';
const NURSERY='94a49c4e28e4d49d4b7f80ee5ecb78f28c1334c9';
const CARPSTEM='906518c0f90fc1d4006284b47ccf943e72093623';
const TISSUE='5eb0021a65eb3593a05c52a0fdfcc08ef69e936278e833d4b5d14960a0889a16';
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
const nurserySources=[t('labs/penny-puddle-015/capability.mjs'),source('GRAFT',NURSERY,'experiments/capability-015/compiler.mjs')];
const stemSources=[source('static-os',CARPSTEM,'scripts/carpstem-differentiate.py'),source('static-os',CARPSTEM,'carpstem/tissue/manifest.json')];
// Native renderer for bounded synthetic descendants; callers must preserve source lineage.
export async function renderNativeStory(request){
 const g=await native(donor('ECON_NURSERY',NURSERY),'experiments/capability-015/compiler.mjs');
 return g.buildLocalCandidate(request);
}
async function nurseryRehearse(){
 const j=await local('labs/penny-puddle-015/capability.mjs');
 const g=await native(donor('ECON_NURSERY',NURSERY),'experiments/capability-015/compiler.mjs');
 const gap=j.findMissingCapability(),request=j.makeGraftRequest(),packet=g.buildLocalCandidate(request);
 const verified=j.verifyGraftLocalProof(request,packet),returned=j.composeWithGraftProof(request,packet);
 if(!verified.canProposeTechnique||returned.originalRoutes!==0||returned.conditionalRoutes!==1)throw Error('Native nursery crossing failed expected control');
 const control=j.composeWithGraftProof(request,{...packet,html:packet.html+'tampered'});
 if(control.conditionalRoutes!==0||control.realSettlementCents!==0)throw Error('Corruption control failed');
 return {schema:'jubilee.nursery-crossing/v1',mode:'SYNTHETIC_RESEARCH',gap,request,packet,verified,returned,corruptionControl:control,actualSettlementCents:0,authority:'none',disposition:'HOLD'};
}
// Imported receipt hashes are integrity checks, never proof of author identity.
// The independently pinned manifest authenticates only the three known tissue files.
const carrierNames=['tool.c','tool','plan.json','receipt.json','tissue/manifest.json','tissue/grammar.py','tissue/interpreter.py','tissue/fabricator.py'];
function inspectCarrier(c){
 bounded(c,900000);
 if(!object(c)||c.schema!=='jubilee.carpstem-carrier/v1'||c.mode!=='SYNTHETIC_RESEARCH'||c.authority!=='none'||c.disposition!=='HOLD'||c.admitted!==false||!object(c.files)||Object.keys(c.files).length!==carrierNames.length||!object(c.proof)||!object(c.request))throw Error('Invalid held carrier');
 const bytes=Object.create(null);
 for(const name of carrierNames){
  const f=c.files[name];
  if(!object(f)||typeof f.base64!=='string'||f.base64.length>180000||typeof f.sha256!=='string'||! /^[a-f0-9]{64}$/.test(f.sha256))throw Error('Invalid carrier file '+name);
  const b=Buffer.from(f.base64,'base64');
  if(b.length>128*1024||b.toString('base64')!==f.base64||sha(b)!==f.sha256)throw Error('Carrier file integrity failure: '+name);
  bytes[name]=b;
 }
 if(sha(bytes['tissue/manifest.json'])!==TISSUE)throw Error('Untrusted inherited tissue anchor');
 const manifest=JSON.parse(bytes['tissue/manifest.json'].toString('utf8'));
 for(const name of ['grammar.py','interpreter.py','fabricator.py'])if(sha(bytes['tissue/'+name])!==manifest.sha256[name])throw Error('Untrusted inherited organ '+name);
 const proof=JSON.parse(bytes['receipt.json'].toString('utf8')),plan=JSON.parse(bytes['plan.json'].toString('utf8'));
 if(canonical(proof)!==canonical(c.proof)||proof.schema!=='carpstem.specialization-receipt/v1'||proof.authority!=='none'||proof.manifest_sha256!==TISSUE||proof.specimen.native_sha256!==sha(bytes.tool)||proof.specimen.native_source_sha256!==sha(bytes['tool.c'])||canonical(plan)!==canonical(proof.specimen.plan)||canonical(c.request.program)!==canonical(proof.specimen.program)||canonical(c.request.examples)!==canonical(proof.specimen.observations.map(({values,expected})=>({values,expected}))))throw Error('Carrier proof mismatch');
 return {bytes,report:{schema:'jubilee.carrier-inspection/v1',carrierId:'sha256:'+sha(canonical(c)),tissueAnchor:TISSUE,fileCount:carrierNames.length,integrity:'MATCH',tissueIdentity:'PINNED_MATCH',originAuthentication:'NOT_ESTABLISHED',importedBinaryExecuted:false,authority:'none',disposition:'HOLD'}};
}
function stemBuild(a,parent=null){
 if(process.env.ECON_ENABLE_FABRICATION!=='1')throw new Unavailable('Set ECON_ENABLE_FABRICATION=1 in trusted local runtime to allow temporary native compilation');
 const root=donor('ECON_STATIC_OS',CARPSTEM);
 if(!object(a.program)||!Array.isArray(a.examples)||a.examples.length<2||a.examples.length>16)throw Error('Provide a typed CARPSTEM program and 2–16 independent expected examples');
 if(new Set(a.examples.map(e=>canonical(e.values))).size!==a.examples.length)throw Error('Examples must have distinct inputs');
 const request={program:a.program,examples:a.examples};bounded(request,30000);
 const tmp=mkdtempSync(resolve(tmpdir(),'econ-carpstem-'));
 try{
 const input=resolve(tmp,'request.json'),output=resolve(tmp,'carrier');writeFileSync(input,JSON.stringify(request),{flag:'wx',mode:0o600});
 let tissue=resolve(root,'carpstem/tissue');
 if(parent){
  const checked=inspectCarrier(parent);
  tissue=resolve(tmp,'inherited-tissue');mkdirSync(tissue);
  for(const name of ['manifest.json','grammar.py','interpreter.py','fabricator.py'])writeFileSync(resolve(tissue,name),checked.bytes['tissue/'+name],{flag:'wx',mode:0o600});
 }
 const argv=['-I','-B',resolve(root,'scripts/carpstem-differentiate.py'),tissue,TISSUE,input,output,'--allow-effect','LOCAL_READ','--allow-effect','LOCAL_COMPUTE','--allow-effect','CREATE_LOCAL_ARTIFACT','--allow-effect','COMPILE_SEED'];
 const raw=execFileSync('python3',argv,{encoding:'utf8',timeout:120000,maxBuffer:1024*1024,stdio:['ignore','pipe','pipe'],cwd:tmp});
 const proof=JSON.parse(raw);
 if(proof.schema!=='carpstem.specialization-receipt/v1'||proof.manifest_sha256!==TISSUE||proof.authority!=='none'||proof.specimen.observations.length!==a.examples.length)throw Error('Unexpected native fabrication receipt');
 const files={};for(const name of ['tool.c','tool','plan.json','receipt.json','tissue/manifest.json','tissue/grammar.py','tissue/interpreter.py','tissue/fabricator.py']){
  const b=readFileSync(resolve(output,name));if(b.length>128*1024)throw Error('Carrier file budget');files[name]={sha256:sha(b),base64:b.toString('base64')};
 }
 if(files.tool.sha256!==proof.specimen.native_sha256||files['tool.c'].sha256!==proof.specimen.native_source_sha256||files['tissue/manifest.json'].sha256!==TISSUE)throw Error('Carrier receipt mismatch');
 return {schema:'jubilee.carpstem-carrier/v1',mode:'SYNTHETIC_RESEARCH',authority:'none',disposition:'HOLD',platform:{os:process.platform,arch:process.arch},request,proof,files,parentCarrierId:parent?'sha256:'+sha(canonical(parent)):null,tissueOrigin:parent?'VERIFIED_INHERITED_BYTES':'PINNED_STATIC_OS_CHECKOUT',nativeExecuted:true,admitted:false,notes:'Temporary native compile and independent examples; portable bytes only, never automatically installed or executed from an imported receipt.'};
 }finally{rmSync(tmp,{recursive:true,force:true});}
}
async function nurseryCycle(){
 const crossing=await nurseryRehearse();
 const before=crossing.returned.originalRoutes,after=crossing.returned.conditionalRoutes;
 // A signed difference, not a scalar value or a monetary gain.
 const program={schema:'carpstem.program/v1',inputs:['int','int'],tokens:['arg1','arg0','sub']};
 const carrier=stemBuild({program,examples:[{values:[before,after],expected:1},{values:[2,2],expected:0},{values:[3,1],expected:-2}]});
 return {schema:'jubilee.nursery-cycle/v1',mode:'SYNTHETIC_RESEARCH',crossing,carrier,observedRouteDelta:carrier.proof.specimen.observations[0],actualMoneyMoved:0,actualProductionAdmitted:0,authority:'none',disposition:'HOLD'};
}
async function capabilityBrief(a){
 const h=await harvestProduction(a);
 const candidate=h.capabilityCandidates.find(c=>c.id===a.candidateId);
 if(!candidate)throw Error('Candidate not found in recomputed harvest');
 return {schema:'jubilee.capability-development-brief/v1',mode:'SYNTHETIC_RESEARCH',sourceFixtureHash:h.sourceFixtureHash,planHash:h.planHash,candidate,deliverable:{kind:'bounded-production-method',inputs:'To be proposed with explicit quantities, units and source rights',output:candidate.desiredOutput},testContract:{control:'Original scenario',experiment:'Independent variant with candidate method',falsifier:'No added target coverage, displaced goals hidden, invented stock or invalid conservation'},receiver:'GRAFT or an explicitly selected suitable constructor; no automatic method selection',authority:'none',status:'HOLD'};
}
const tools=[
 {name:'species_catalog',description:'Discover distinct economic species, owner rules, provenance and unresolved contracts.',inputSchema:blank,example:{},sources:[t('inte-great/README.md')],call:async()=>speciesCatalog()},
 {name:'species_crossing',description:'Compose an explicitly held proposal with independently typed economic legs; no conversion, authorization or settlement.',inputSchema:objSchema({legs:{type:'array',items:jsonObject,minItems:2,maxItems:8}},['legs']),example:{legs:[{id:'a',species:'PENNY',quantity:1,unit:'penny-unit',sourceRef:'fictional-box',from:'A',to:'B'},{id:'b',species:'MATTER',quantity:1,unit:'bundle',sourceRef:'fictional-wood',from:'B',to:'A'}]},sources:[t('inte-great/README.md')],call:async a=>crossingProposal(a)},
 {name:'hum_preview',description:'Preview pinned Android local HUM rules via JS projection; not native wallet execution or issuance.',inputSchema:objSchema({previousMask:{type:'integer',minimum:0,maximum:15},qualifiedTodayMs:{type:'integer',minimum:0},currentSingle:{type:'boolean'}},['previousMask','qualifiedTodayMs']),example:{previousMask:0,qualifiedTodayMs:1800000},sources:[source('HUMKIN','b1a08b1e29879b90575a4722ede186bb36d860e2','apps/android/app/src/main/java/org/abundent/humkinradio/HumEconomy.java')],call:async a=>humPreview(a)},
 {name:'puddle_plan',description:'Native PUDDLE tender feasibility for reported fictional balances; no account access or payment.',inputSchema:objSchema({amountCents:{type:'integer',minimum:1},sources:{type:'array',items:jsonObject,minItems:1,maxItems:40},merchant:jsonObject},['amountCents','sources','merchant']),example:{amountCents:200,sources:[{id:'a',balanceCents:120,canTenderHere:true},{id:'b',balanceCents:80,canTenderHere:true}],merchant:{allowsSplitTender:true}},sources:[t('labs/puddle-001/planner.mjs')],call:async a=>(await local('labs/puddle-001/planner.mjs')).planPurchase(a)},
 {name:'penny_rehearse',description:'Native signed synthetic PENNY work, backing, release, transfer, redemption and audit demonstration. No real coins or keys returned.',inputSchema:blank,example:{},sources:[source('Jubilee-treasury',PENNY,'src/penny-work-matter-demo-014.mjs')],call:async()=>{const m=await native(donor('ECON_PENNY',PENNY),'src/penny-work-matter-demo-014.mjs');const r=m.demo();return {schema:r.schema,stages:r.stages,finalStateHead:r.finalStateHead,note:r.note,actualIssued:0};}},

 {name:'treasury_rehearse',description:'Run the original INTE-GREAT five-engine synthetic rehearsal (ANGEL, ANCHOR, QUESTION, CONCORD, EXODUS).',inputSchema:blank,example:{},sources:[t('inte-great/run.mjs')],call:async()=>{const m=await local('inte-great/run.mjs');return m.run();}},
 {name:'concord_fixture',description:'Return native editable CONCORD agreement cards. All actors and offers must remain fictional.',inputSchema:blank,example:{},sources:[t('labs/penny-puddle-014/composer.mjs')],call:async()=>{const m=await local('labs/penny-puddle-014/composer.mjs');return m.makeAgreementFixture();}},
 {name:'concord_plan',description:'Find conditional multilateral agreements from first-person offer cards. Never a binding agreement.',inputSchema:objSchema({fixture:jsonObject}),example:{},sources:[t('labs/penny-puddle-014/composer.mjs')],call:async a=>{const m=await local('labs/penny-puddle-014/composer.mjs');return m.synthesizeAgreements(a.fixture??m.makeAgreementFixture());}},
 {name:'angel_rehearse',description:'Run native gift-forward and replenishment conservation example, fictional money only.',inputSchema:blank,example:{},sources:[t('labs/penny-puddle-008/demo.mjs')],call:async()=>{const m=await local('labs/penny-puddle-008/demo.mjs');return m.runAngelCycle();}},
 {name:'production_fixture',description:'Get editable native UNFUTURES inventory, typed recipes and goals. Requires pinned GRAFT checkout.',inputSchema:blank,example:{},sources:[g('unfutures/generator.mjs')],call:async()=>{const m=await graft();return m.makeGenerativeFixture();}},
 {name:'production_plan',description:'Native bounded recursive production planning. Explicit units, locations, stock, recipes and goal priorities; returns proposed output, not stock.',inputSchema:objSchema({fixture:jsonObject,maxDepth:{type:'integer',minimum:0,maximum:8},maxNodes:{type:'integer',minimum:10,maximum:100000}}),example:{maxDepth:6,maxNodes:20000},sources:[g('unfutures/generator.mjs')],call:async a=>{const m=await graft();return m.compilePossibilities(a.fixture??m.makeGenerativeFixture(),{maxDepth:a.maxDepth??6,maxNodes:a.maxNodes??20000});}},
 {name:'production_shadow',description:'Project only terminal hypothetical output from a native production plan; conflicting goal reservations stay explicit. Never stock.',inputSchema:objSchema({fixture:jsonObject,maxDepth:{type:'integer',minimum:0,maximum:8},maxNodes:{type:'integer',minimum:10,maximum:100000}}),example:{},sources:[g('unfutures/generator.mjs')],call:async a=>{const m=await graft();return m.shadowOffersForReactor(m.compilePossibilities(a.fixture??m.makeGenerativeFixture(),{maxDepth:a.maxDepth??6,maxNodes:a.maxNodes??20000}));}},
 {name:'production_compare',description:'Compare 2-4 independent hypothetical economies under the same search bounds; never sum competing outputs.',inputSchema:objSchema({variants:{type:'array',items:jsonObject,minItems:2,maxItems:4},maxDepth:{type:'integer',minimum:0,maximum:8},maxNodes:{type:'integer',minimum:10,maximum:100000}},['variants']),example:{variants:[]},sources:[g('unfutures/generator.mjs')],call:compareProduction},
 {name:'production_harvest',description:'Recompute a scenario and return terminal proposed outputs, unmet goals and held capability-development questions. No inventory or capability admission.',inputSchema:objSchema({fixture:jsonObject,maxDepth:{type:'integer',minimum:0,maximum:8},maxNodes:{type:'integer',minimum:10,maximum:100000}}),example:{},sources:[g('unfutures/generator.mjs')],call:harvestProduction},
 {name:'capability_brief',description:'Recompute an unmet production goal and prepare a held capability-development brief for a human or AI; no automatic code generation.',inputSchema:objSchema({fixture:jsonObject,candidateId:{type:'string'},maxDepth:{type:'integer',minimum:0,maximum:8},maxNodes:{type:'integer',minimum:10,maximum:100000}},['candidateId']),example:{candidateId:'candidate-goal-table'},sources:[g('unfutures/generator.mjs')],call:capabilityBrief},
 {name:'nursery_rehearse',description:'Run original Jubilee missing-verb detection, GRAFT artifact construction, native verification and CONCORD reentry, with corruption control.',inputSchema:blank,example:{},sources:nurserySources,call:nurseryRehearse},
 {name:'carpstem_build',description:'Explicitly compile bounded typed arithmetic/Boolean program with original Static OS CARPSTEM, independent examples and portable carrier. Requires trusted local enablement; temporary filesystem and compiler effects.',inputSchema:objSchema({program:jsonObject,examples:{type:'array',items:jsonObject,minItems:2,maxItems:16}},['program','examples']),example:{program:{schema:'carpstem.program/v1',inputs:['int','int'],tokens:['arg1','arg0','sub']},examples:[{values:[0,1],expected:1},{values:[3,1],expected:-2}]},sources:stemSources,call:stemBuild},
 {name:'nursery_cycle',description:'Native GRAFT artifact return opens a conditional CONCORD route; Static OS fabricates a reusable signed route-delta instrument and runs independent controls. Explicit fabrication opt-in required.',inputSchema:blank,example:{},sources:[...nurserySources,...stemSources],call:nurseryCycle},
 {name:'carrier_inspect',description:'Verify portable carrier bytes and independently pinned tissue identity; no imported execution or author authentication.',inputSchema:objSchema({carrier:jsonObject},['carrier']),example:{},sources:stemSources,call:async a=>inspectCarrier(a.carrier).report},
 {name:'carrier_descend',description:'Use verified inherited tissue to compile a new bounded instrument, with new independent examples. Never execute imported binary. Explicit local fabrication opt-in required.',inputSchema:objSchema({carrier:jsonObject,program:jsonObject,examples:{type:'array',items:jsonObject,minItems:2,maxItems:16}},['carrier','program','examples']),example:{},sources:stemSources,call:async a=>stemBuild(a,a.carrier)},
 {name:'matter_idea_compose',description:'Native Mattercraft/Ideacraft distinction: consumptive material and nonconsumptive creative descent. Does not create rights, inventory or currency.',inputSchema:objSchema({profileId:{type:'string'},topic:{type:'string',maxLength:240},claimedWood:{type:'integer'},observedWood:{type:'integer'},proposedBurn:{type:'integer'},expression:{type:'string'}}),example:{claimedWood:42,observedWood:39,proposedBurn:4,expression:'panels'},sources:[w('bridge/harmony/craft-economy.mjs')],call:async a=>(await webz()).composeMatterIdeaCraft(a)},
 {name:'matter_idea_verify',description:'Verify the native craft candidate hash; integrity only, not actual production or rights.',inputSchema:objSchema({candidate:jsonObject},['candidate']),example:{},sources:[w('bridge/harmony/craft-economy.mjs')],call:async a=>({valid:await (await webz()).verifyMatterIdeaCraft(a.candidate)})}
];
export function catalog(){return {schema:'jubilee.economic-workbench.catalog/v1',mode:'SYNTHETIC_RESEARCH',instruments:tools.map(({call,...x})=>({...x,requires:x.name==='penny_rehearse'?'ECON_PENNY': ['species_catalog','species_crossing','hum_preview'].includes(x.name)?'No external donor required':x.name==='nursery_cycle'?'ECON_NURSERY + ECON_STATIC_OS + ECON_ENABLE_FABRICATION':x.name==='nursery_rehearse'?'ECON_NURSERY':['carpstem_build','carrier_descend'].includes(x.name)?'ECON_STATIC_OS + ECON_ENABLE_FABRICATION':x.name==='carrier_inspect'?'No external donor required':x.sources[0].repo==='GRAFT'?'ECON_GRAFT':x.sources[0].repo==='webZ'?'ECON_WEBZ':'Treasury checkout',authority:'none'})),threads:[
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
 if(p.type==='object'&&!object(v)||p.type==='array'&&!Array.isArray(v)||p.type==='boolean'&&typeof v!=='boolean'||p.type==='string'&&typeof v!=='string'||p.type==='integer'&&!Number.isSafeInteger(v))throw Error('Invalid input: '+k);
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
export const examples={inheritance:{steps:[{id:'parent',tool:'carpstem_build',args:{program:{schema:'carpstem.program/v1',inputs:['int','int'],tokens:['arg0','arg1','add']},examples:[{values:[2,3],expected:5},{values:[-2,3],expected:1}]}},{id:'inspection',tool:'carrier_inspect',args:{carrier:{$ref:'parent'}}},{id:'child',tool:'carrier_descend',args:{carrier:{$ref:'parent'},program:{schema:'carpstem.program/v1',inputs:['int','int'],tokens:['arg0','arg1','min']},examples:[{values:[2,3],expected:2},{values:[-2,3],expected:-2}]}}]},nursery:{steps:[{id:'crossing',tool:'nursery_rehearse'}]},nativeNursery:{steps:[{id:'cycle',tool:'nursery_cycle'}]},craft:{steps:[{id:'craft',tool:'matter_idea_compose',args:{expression:'panels'}},{id:'verify',tool:'matter_idea_verify',args:{candidate:{$ref:'craft'}}}]},production:{steps:[{id:'fixture',tool:'production_fixture'},{id:'plan',tool:'production_plan',args:{fixture:{$ref:'fixture'}}},{id:'shadow',tool:'production_shadow',args:{fixture:{$ref:'fixture'}}}]},harvest:{steps:[{id:'fixture',tool:'production_fixture'},{id:'harvest',tool:'production_harvest',args:{fixture:{$ref:'fixture'}}}]},concord:{steps:[{id:'cards',tool:'concord_fixture'},{id:'plan',tool:'concord_plan',args:{fixture:{$ref:'cards'}}}]}};
