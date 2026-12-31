import {createHash} from 'node:crypto';
import {canonical,call} from './engine.mjs';
import {listAssets,readAsset} from './nursery.mjs';
import {workspace} from './workspace.mjs';
const sha=x=>'sha256:'+createHash('sha256').update(canonical(x)).digest('hex');
const seal=body=>({...body,cutId:sha(body)});
const unique=xs=>[...new Set(xs)].sort();
const dimensions=['productiveCapacity','realizedAccess','generativity','regeneration','resilience','independence'];
const alias=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const key=x=>typeof x==='string'&&/^sha256:[a-f0-9]{64}$/.test(x);
// GGC is an evidence vector, not a scalar, balance, or issuance oracle.
export async function observe({settlement,fixture,exclude=[]},store=workspace()){
 if(!alias(settlement)||!fixture||!Array.isArray(exclude)||exclude.length>100||!exclude.every(key))throw Error('Explicit settlement, synthetic fixture and bounded exclusion list required');
 const index=await listAssets({},store);
 const excluded=new Set(exclude),assets=[],refused=[...index.refused];
 for(const row of index.entries){
  if(excluded.has(row.assetId))continue;
  try{const {asset:a}=await readAsset(row.recordId,store);assets.push(a);}catch(e){refused.push({recordId:row.recordId,error:String(e.message).slice(0,180)});}
 }
 const p=await call('production_plan',{fixture});
 if(p.status!=='COMPUTED')throw Error('Native plan '+p.status+': '+p.error);
 const byKind=Object.fromEntries(['instrument','artifact','recipe','method'].map(k=>[k,unique(assets.filter(a=>a.kind===k).map(a=>a.assetId))]));
 const programs=unique(assets.filter(a=>a.kind==='instrument'&&a.inspection==='PINNED_TISSUE_MATCH').map(a=>sha(a.payload.request.program)));
 const tissue=unique(assets.filter(a=>a.kind==='instrument'&&a.inspection==='PINNED_TISSUE_MATCH').map(a=>a.payload.files['tissue/manifest.json'].sha256));
 const routes=unique(p.result.result.goalIds),unmet=unique(p.result.result.unmet);
 const recipes=unique(p.result.proposal.steps.map(s=>s.recipeId));
 const inventory=fixture.inventory.map(x=>({id:x.id,town:x.town,resource:x.resource,unit:x.unit,quantity:x.quantity})).sort((a,b)=>a.id.localeCompare(b.id));
 const body={schema:'jubilee.ggc.cut/v1',settlement,scopeHash:sha({settlement,goals:fixture.goals}),scenarioHash:sha(fixture),planReceiptId:p.receiptId,mode:'SYNTHETIC_RESEARCH',authority:'none',
 dimensions:{
 productiveCapacity:{proposedGoalIds:routes,unmetGoalIds:unmet,proposedRecipeIds:recipes,inventory,distinctHeldPrograms:programs,status:'SCENARIO_PROJECTION'},
 realizedAccess:{status:'UNOBSERVED',realDeliveries:null},
 generativity:{heldAssetIds:byKind,distinctPinnedTissueFamilies:tissue,status:'LOCAL_HELD_RECORDS'},
 regeneration:{descendantClaimIds:unique(assets.filter(a=>a.parentCarrierId).map(a=>a.assetId)),parentCarrierClaims:unique(assets.map(a=>a.parentCarrierId).filter(Boolean)),status:'LINEAGE_CLAIMS_NOT_INDEPENDENTLY_AUTHENTICATED'},
 resilience:{status:'UNOBSERVED',coldRecovery:null,excludedAssetIds:unique(exclude)},
 independence:{status:'UNOBSERVED',externalDependencies:null}
 },refused,limitations:['No physical output or realized access inferred','No currency issuance or universal score','Held assets do not automatically become planner inputs','Duplicate program identities count once','Exclusions simulate loss of records only, not infrastructure'],actualCurrencyIssued:0};
 return seal(body);
}
function checkCut(c){
 if(!c||c.schema!=='jubilee.ggc.cut/v1'||c.authority!=='none'||c.mode!=='SYNTHETIC_RESEARCH')throw Error('Not a GGC research cut');
 const {cutId,...body}=c;if(sha(body)!==cutId||!dimensions.every(k=>Object.hasOwn(c.dimensions,k)))throw Error('Invalid cut integrity');
}
const delta=(a,b)=>({gained:b.filter(x=>!a.includes(x)),lost:a.filter(x=>!b.includes(x)),before:a.length,after:b.length});
export function compare({before,after}){
 checkCut(before);checkCut(after);if(before.scopeHash!==after.scopeHash)throw Error('Different settlement or goal scope: compare separately');
 const a=before.dimensions,b=after.dimensions;
 return {schema:'jubilee.ggc.comparison/v1',before:before.cutId,after:after.cutId,authority:'none',evidence:'UNAUTHENTICATED_CONTENT_HASHED_CUTS',
 changes:{proposedGoals:delta(a.productiveCapacity.proposedGoalIds,b.productiveCapacity.proposedGoalIds),proposedRecipes:delta(a.productiveCapacity.proposedRecipeIds,b.productiveCapacity.proposedRecipeIds),heldPrograms:delta(a.productiveCapacity.distinctHeldPrograms,b.productiveCapacity.distinctHeldPrograms),tissueFamilies:delta(a.generativity.distinctPinnedTissueFamilies,b.generativity.distinctPinnedTissueFamilies),descendantClaims:delta(a.regeneration.descendantClaimIds,b.regeneration.descendantClaimIds),assetKinds:Object.fromEntries(Object.keys(a.generativity.heldAssetIds).map(k=>[k,delta(a.generativity.heldAssetIds[k],b.generativity.heldAssetIds[k])]))},unobserved:['realizedAccess','resilience','independence'],noScalar:true,actualCurrencyIssued:0};
}
export async function stress(args,store=workspace()){
 if(!Array.isArray(args.exclude)||!args.exclude.length)throw Error('Explicit loss set required');
 const before=await observe({...args,exclude:[]},store),after=await observe(args,store);
 return {schema:'jubilee.ggc.record-loss/v1',before,after,comparison:compare({before,after}),authority:'none',scope:'Local record availability only; not a recovery or uptime test'};
}
