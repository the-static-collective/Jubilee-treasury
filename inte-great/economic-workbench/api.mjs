import {catalog,call,workflow,verify,examples} from './engine.mjs';
import {plant,readAsset,listAssets,descendAsset} from './nursery.mjs';
import {offer,discover,exportAssets,receive} from './carpollination.mjs';
import {observe,compare,stress} from './ggc.mjs';
import {replay as nucarpReplay,fixture as nucarpFixture} from './nucarp.mjs';
import {reserveReplay,fixture as photosynthesisFixture,photosynthesis} from './photosynthesis.mjs';
import {metabolize} from './metabolism.mjs';
import {cultureMetabolism} from './culture-metabolism.mjs';
import {atlas,routes} from './ecology.mjs';
import {openHome,readHome,updateHome,listHomes,navigateHome} from './home.mjs';
import {prepare,takeStep} from './agency.mjs';
import {fixtures as oozeFixtures,explore as oozeExplore,compare as oozeCompare,preserve as oozePreserve,reenter as oozeReenter} from './ooze.mjs';
import {intake as oozeIntake,trial as oozeTrial,rotation as oozeRotation,preserve as oozeLanguageSave,fixtures as oozeCommonsFixtures} from './ooze-language.mjs';
import {workspace} from './workspace.mjs';
import {inspect as fruitInspect,preserve as fruitPreserve} from './fruit-exchange/bridge.mjs';
const schema=(properties={},required=[])=>({type:'object',properties,required,additionalProperties:false});
export const extraTools=[
 {name:'fruit_exchange_inspect',description:'Replay the pinned synthetic Fruit Exchange 011 lineage, custody succession and native production. HOLD only; no financial issuance.',inputSchema:schema()},
 {name:'fruit_exchange_preserve',description:'Explicitly preserve the exact independently replayed fixture as a held crossing in the native workbench.',inputSchema:schema({confirm:{type:'boolean'},expectedProof:{type:'string'}},['confirm','expectedProof'])},
 {name:'workbench_catalog',description:'Discover economic instruments, source coordinates and unresolved organs.',inputSchema:schema()},
 {name:'workbench_examples',description:'Retrieve runnable workflow examples.',inputSchema:schema()},
 {name:'workbench_workflow',description:'Compose 1–8 native instrument steps using prior result references.',inputSchema:schema({steps:{type:'array',items:{type:'object'}}},['steps'])},
 {name:'workbench_verify',description:'Check receipt content integrity, not truth or authority.',inputSchema:schema({receipt:{type:'object'}},['receipt'])},
 {name:'workbench_run_saved',description:'Run an explicitly selected saved synthetic workflow; never autosaves or grants authority.',inputSchema:schema({id:{type:'string'}},['id'])},
 {name:'nursery_plant',description:'Save a held productive asset derived from a research receipt; no automatic admission.',inputSchema:schema({receipt:{type:'object'},kind:{type:'string',enum:['instrument','artifact','recipe','method']},selection:{type:'string'}},['receipt','kind'])},
 {name:'nursery_list',description:'Search and verify locally held productive assets.',inputSchema:schema({kind:{type:'string'},query:{type:'string'}})},
 {name:'nursery_read',description:'Reinspect a held productive asset and its source receipt.',inputSchema:schema({recordId:{type:'string'}},['recordId'])},
 {name:'nursery_descend',description:'Explicitly fabricate from a saved verified carrier; local fabrication opt-in required.',inputSchema:schema({recordId:{type:'string'},program:{type:'object'},examples:{type:'array',items:{type:'object'}}},['recordId','program','examples'])},
 {name:'carpollination_offer',description:'Advertise selected held nursery assets without publishing full source receipts.',inputSchema:schema({settlement:{type:'string'},recordIds:{type:'array',items:{type:'string'}}},['settlement','recordIds'])},
 {name:'carpollination_discover',description:'Compare explicit capability needs against a received offer; matches remain hypotheses.',inputSchema:schema({offer:{type:'object'},needs:{type:'array',items:{type:'object'}}},['offer','needs'])},
 {name:'carpollination_export',description:'Create a portable packet containing explicitly selected research assets and receipts.',inputSchema:schema({offer:{type:'object'},recordIds:{type:'array',items:{type:'string'}},destination:{type:'string'}},['offer','recordIds','destination'])},
 {name:'carpollination_receive',description:'Independently verify a selected transfer packet and preserve held assets and a local crossing receipt.',inputSchema:schema({packet:{type:'object'},settlement:{type:'string'}},['packet','settlement'])},
 {name:'ggc_observe',description:'Observe six separate GGC evidence dimensions against an explicit synthetic scenario and held nursery inventory. No scalar or issuance.',inputSchema:schema({settlement:{type:'string'},fixture:{type:'object'},exclude:{type:'array',items:{type:'string'}}},['settlement','fixture'])},
 {name:'ggc_compare',description:'Compare two same-scope content-hashed capacity cuts, including lost capabilities; not an authenticated history.',inputSchema:schema({before:{type:'object'},after:{type:'object'}},['before','after'])},
 {name:'ggc_stress',description:'Compare available records against an explicit simulated record-loss set; not an actual recovery trial.',inputSchema:schema({settlement:{type:'string'},fixture:{type:'object'},exclude:{type:'array',items:{type:'string'}}},['settlement','fixture','exclude'])},
 {name:'nucarp_fixture',description:'Retrieve editable synthetic seasonal production and access issuance scenario.',inputSchema:schema()},
 {name:'nucarp_replay',description:'Replay bounded offer-specific access issuance, transfer, use and expiry with separate corpus and fabrication budget. No real money or rights.',inputSchema:schema({season:{type:'string'},corpusCents:{type:'integer'},projectBudgetCents:{type:'integer'},events:{type:'array',items:{type:'object'}}},['season','corpusCents','projectBudgetCents','events'])},
 {name:'reserve_replay',description:'Replay fictional external intake, segregated corpus, backing commitments, losses, redemption and fabrication expenditure.',inputSchema:schema({events:{type:'array',items:{type:'object'}}},['events'])},
 {name:'photosynthesis_fixture',description:'Prepare a synthetic production circuit using an explicitly selected saved native artifact record.',inputSchema:schema({recordId:{type:'string'}},['recordId'])},
 {name:'photosynthesis_replay',description:'Rebuild the selected native artifact, compare bytes, replay reserve partition and NuCARP access, return local delivery bytes. No actual settlement.',inputSchema:schema({season:{type:'string'},reserveEvents:{type:'array',items:{type:'object'}},offerings:{type:'array',items:{type:'object'}},activity:{type:'array',items:{type:'object'}}},['season','reserveEvents','offerings','activity'])},
 {name:'metabolism_run',description:'Rebuild a held original GRAFT artifact and generate 1–4 descendant editions from actual parent bytes.',inputSchema:schema({recordId:{type:'string'},steps:{type:'array',items:{type:'string',enum:['reverse','rotate','annotate']}}},['recordId','steps'])},
 {name:'culture_metabolism',description:'Run the source-pinned eleven-repository CANNON return loop from descendant-derived topic. Explicit local opt-in, Node 24 and installed donor dependencies required.',inputSchema:schema({recordId:{type:'string'},steps:{type:'array',items:{type:'string'}}},['recordId','steps'])},
 {name:'ecology_atlas',description:'Inspect typed transformation edges, registered tools, owner boundaries and unresolved contracts.',inputSchema:schema()},
 {name:'ecology_routes',description:'Discover bounded hypothetical paths from available types to a goal type; no automatic execution or argument binding.',inputSchema:schema({available:{type:'array',items:{type:'string'}},goal:{type:'string'},maxDepth:{type:'integer',minimum:0,maximum:8}},['available','goal'])},
 {name:'home_open',description:'Create an explicit synthetic participant home; no authenticated account or external effects.',inputSchema:schema({participant:{type:'string'},settlement:{type:'string'},role:{type:'string',enum:['human','ai','cooperative']}},['participant','settlement','role'])},
 {name:'home_read',description:'Replay and inspect a selected immutable home revision.',inputSchema:schema({recordId:{type:'string'}},['recordId'])},
 {name:'home_update',description:'Save explicit participant changes as a descendant revision; competing branches are preserved.',inputSchema:schema({recordId:{type:'string'},events:{type:'array',items:{type:'object'}}},['recordId','events'])},
 {name:'home_list',description:'Discover locally observed participant home heads, including divergent revisions.',inputSchema:schema()},
 {name:'home_navigate',description:'Discover possible economic routes from inspected home references and explicitly declared additional types.',inputSchema:schema({recordId:{type:'string'},goal:{type:'string'},additionalTypes:{type:'array',items:{type:'string'}},maxDepth:{type:'integer'}},['recordId','goal'])},
 {name:'agency_prepare',description:'Prepare a bounded research plan for an existing participant project.',inputSchema:schema({recordId:{type:'string'},projectId:{type:'string'},goal:{type:'string'},additionalTypes:{type:'array',items:{type:'string'}},maxDepth:{type:'integer'}},['recordId','projectId','goal'])},
 {name:'agency_step',description:'Execute one explicitly confirmed allowlisted research operation and preserve its result in a descendant home.',inputSchema:schema({plan:{type:'object'},edgeId:{type:'string'},args:{type:'object'},confirm:{type:'boolean'}},['plan','edgeId','args','confirm'])},
 {name:'ooze_fixtures',description:'Retrieve two invented local ecologies with identical recipe vocabulary but different resources.',inputSchema:schema()},
 {name:'ooze_explore',description:'Probe locally declared transformations without prescribing a final form. Protect explicit resource floors and existing goals.',inputSchema:schema({place:{type:'string'},conditions:{type:'array'},fixture:{type:'object'},protectedLots:{type:'array'},protectedGoals:{type:'array'},hypotheses:{type:'array'}},['place','conditions','fixture','protectedLots','protectedGoals','hypotheses'])},
 {name:'ooze_compare',description:'Recompute two independent local developmental fields and compare reachable forms without pooling stocks.',inputSchema:schema({left:{type:'object'},right:{type:'object'}},['left','right'])},
 {name:'ooze_preserve',description:'Explicitly preserve a synthetic developmental field and its native computation for later reentry.',inputSchema:schema({spec:{type:'object'},confirm:{type:'boolean'}},['spec','confirm'])},
 {name:'ooze_reenter',description:'Cold-replay a stored field against pinned native machinery.',inputSchema:schema({recordId:{type:'string'}},['recordId'])},
 {name:'ooze_language',description:'Preserve exact informal language and caller-supplied interpretations with source spans; no inferred facts or consent.',inputSchema:schema({text:{type:'string'},sourceRef:{type:'string'},readings:{type:'array'}},['text','sourceRef','readings'])},
 {name:'ooze_trial',description:'Test one new transformation hypothesis against an unchanged local control, protected resources and needs.',inputSchema:schema({spec:{type:'object'},language:{type:'object'},readingId:{type:'string'},recipe:{type:'object'},hypothesis:{type:'object'}},['spec','language','readingId','recipe','hypothesis'])},
 {name:'ooze_rotation',description:'Explore independent synthetic host availability without booking venues or inferring consent.',inputSchema:schema({days:{type:'array'},hosts:{type:'array'},requireAccess:{type:'boolean'}},['days','hosts'])},
 {name:'ooze_language_save',description:'Explicitly save a local source-span interpretation specimen.',inputSchema:schema({text:{type:'string'},sourceRef:{type:'string'},readings:{type:'array'},confirm:{type:'boolean'}},['text','sourceRef','readings','confirm'])},
 {name:'ooze_commons_fixtures',description:'Synthetic East and West Bank, rotating church and novel transformation controls.',inputSchema:schema()},
 {name:'workspace_list',description:'List saved local synthetic scenarios and receipts.',inputSchema:schema()},
 {name:'workspace_read',description:'Read and verify a local workspace record.',inputSchema:schema({id:{type:'string'}},['id'])},
 {name:'workspace_save',description:'Explicitly save a synthetic scenario or receipt to configured local workspace. No external effects.',inputSchema:schema({kind:{type:'string',enum:['scenario','receipt']},value:{type:'object'},title:{type:'string'}},['kind','value'])}
];
export function toolList(){return [...catalog().instruments,...extraTools].map(({name,description,inputSchema})=>({name,description,inputSchema}));}
export async function dispatch(name,args={}){
 if(!args||typeof args!=='object'||Array.isArray(args))throw Error('Object arguments required');
 const t=extraTools.find(x=>x.name===name);
 if(t){for(const k of Object.keys(args))if(!Object.hasOwn(t.inputSchema.properties,k))throw Error('Unexpected argument: '+k);for(const k of t.inputSchema.required??[])if(!Object.hasOwn(args,k))throw Error('Missing argument: '+k);}
 switch(name){
 case 'fruit_exchange_inspect':return fruitInspect(args);
 case 'fruit_exchange_preserve':return fruitPreserve(args);
 case 'workbench_catalog':return catalog();
 case 'workbench_examples':return examples;
 case 'workbench_workflow':return workflow(args);
 case 'workbench_verify':return {valid:verify(args.receipt)};
 case 'workbench_run_saved':{const r=workspace().read(args.id);if(r.body.kind!=='scenario')throw Error('Expected saved scenario');return workflow(r.body.value);}
 case 'nursery_plant':return plant(args);
 case 'nursery_list':return listAssets(args);
 case 'nursery_read':return readAsset(args.recordId);
 case 'nursery_descend':return descendAsset(args);
 case 'carpollination_offer':return offer(args);
 case 'carpollination_discover':return discover(args);
 case 'carpollination_export':return exportAssets(args);
 case 'carpollination_receive':return receive(args);
 case 'ggc_observe':return observe(args);
 case 'ggc_compare':return compare(args);
 case 'ggc_stress':return stress(args);
 case 'nucarp_fixture':return nucarpFixture();
 case 'nucarp_replay':return nucarpReplay(args);
 case 'reserve_replay':return reserveReplay(args);
 case 'photosynthesis_fixture':return photosynthesisFixture(args.recordId);
 case 'photosynthesis_replay':return photosynthesis(args);
 case 'metabolism_run':return metabolize(args);
 case 'culture_metabolism':return cultureMetabolism(args);
 case 'ecology_atlas':return atlas(toolList());
 case 'ecology_routes':return routes(args,toolList());
 case 'home_open':return openHome(args);
 case 'home_read':return readHome(args.recordId);
 case 'home_update':return updateHome(args);
 case 'home_list':return listHomes();
 case 'home_navigate':return navigateHome(args,toolList());
 case 'agency_prepare':return prepare(args,toolList());
 case 'agency_step':return takeStep(args,toolList());
 case 'ooze_fixtures':return oozeFixtures();
 case 'ooze_explore':return oozeExplore(args);
 case 'ooze_compare':return oozeCompare(args);
 case 'ooze_preserve':return oozePreserve(args);
 case 'ooze_reenter':return oozeReenter(args);
 case 'ooze_language':return oozeIntake(args);
 case 'ooze_trial':return oozeTrial(args);
 case 'ooze_rotation':return oozeRotation(args);
 case 'ooze_language_save':return oozeLanguageSave(args);
 case 'ooze_commons_fixtures':return oozeCommonsFixtures();
 case 'workspace_list':return workspace().list();
 case 'workspace_read':return workspace().read(args.id);
 case 'workspace_save':return workspace().save(args.kind,args.value,args.title);
 default:return call(name,args);
 }
}
