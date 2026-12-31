import {createHash} from 'node:crypto';
import {canonical,verify,call} from './engine.mjs';
import {workspace} from './workspace.mjs';
const sha=x=>'sha256:'+createHash('sha256').update(canonical(x)).digest('hex');
const text=x=>typeof x==='string'&&x.length>0&&x.length<=120;
const kinds=['instrument','artifact','recipe','method'];
// This is a held library of claims and inspected bytes, not issuance or admission.
async function derive(receipt,kind,selection){
 if(!kinds.includes(kind)||!verify(receipt)||receipt.schema!=='jubilee.economic-workbench.receipt/v1'||receipt.status!=='COMPUTED'||receipt.mode!=='SYNTHETIC_RESEARCH'||receipt.authority!=='none')throw Error('Expected a computed research receipt of supported kind');
 if(selection!==undefined&&!text(selection))throw Error('Invalid selection');
 const r=receipt.result;let payload,description,inspection='CLAIM_ONLY',parent=null;
 if(kind==='instrument'&&['carpstem_build','carrier_descend','nursery_cycle'].includes(receipt.instrument)){
  payload=receipt.instrument==='nursery_cycle'?r.carrier:r;
  const v=await call('carrier_inspect',{carrier:payload});
  if(v.status!=='COMPUTED')throw Error('Carrier inspection refused: '+v.error);
  inspection='PINNED_TISSUE_MATCH';parent=payload.parentCarrierId??null;
  description='Typed native instrument and inherited construction tissue';
 }else if(kind==='artifact'&&['nursery_rehearse','nursery_cycle'].includes(receipt.instrument)){
  const c=receipt.instrument==='nursery_cycle'?r.crossing:r;
  if(c?.packet?.receipt?.artifactDigestSha256!==createHash('sha256').update(c.packet.html).digest('hex'))throw Error('Artifact digest mismatch');
  payload=c.packet;description='Offline cultural artifact candidate';inspection='BYTES_MATCH_ONLY';
 }else if(kind==='recipe'&&receipt.instrument==='production_plan'){
  const v=r?.proposal?.steps?.find(s=>s.recipeId===selection);
  if(!v)throw Error('Choose a recipe ID in the proposed plan');
  const original=receipt.input?.fixture?.recipes?.find(s=>s.id===selection);
  if(!original)throw Error('Pass an explicit fixture to production_plan before harvesting a reusable recipe');
  payload={recipe:original,proposedStep:v};description='Typed production recipe, not stock';
 }else if(kind==='method'&&receipt.instrument==='capability_brief'){
  payload=r;description='Held missing-capability development brief';
 }else throw Error('Receipt does not support this asset kind');
 const body={schema:'jubilee.nursery.asset/v1',kind,description,selection:selection??null,sourceReceiptId:receipt.receiptId,parentCarrierId:parent,payload,inspection,originAuthentication:'NOT_ESTABLISHED',authority:'none',disposition:'HOLD',actualEconomicAdmission:false};
 return {...body,assetId:sha(body)};
}
export async function plant({receipt,kind,selection},store=workspace()){
 const asset=await derive(receipt,kind,selection);
 const record=store.save('nursery',{asset,receipt},asset.assetId);
 return {recordId:record.id,asset};
}
export async function readAsset(recordId,store=workspace()){
 const r=store.read(recordId);if(r.body.kind!=='nursery')throw Error('Not a nursery record');
 const {asset,receipt}=r.body.value;
 const fresh=await derive(receipt,asset.kind,asset.selection??undefined);
 if(canonical(asset)!==canonical(fresh))throw Error('Nursery derivation mismatch');
 return {recordId,asset:fresh,receipt};
}
export async function listAssets({kind,query=''}={},store=workspace()){
 if(kind!==undefined&&!kinds.includes(kind))throw Error('Invalid asset kind');
 if(typeof query!=='string'||query.length>120)throw Error('Invalid search');
 const entries=[],refused=[];
 for(const row of store.list().filter(r=>r.kind==='nursery')){
  try{const {asset:a}=await readAsset(row.id,store);
   if(kind&&kind!==a.kind)continue;
   const index=[a.assetId,a.description,a.selection,a.parentCarrierId,a.payload?.request?.program?.tokens?.join(' '),a.payload?.candidate?.id].join(' ').toLowerCase();
   if(!index.includes(query.toLowerCase()))continue;
   entries.push({recordId:row.id,assetId:a.assetId,kind:a.kind,description:a.description,inspection:a.inspection,sourceReceiptId:a.sourceReceiptId,parentCarrierId:a.parentCarrierId,disposition:a.disposition});
  }catch(e){refused.push({recordId:row.id,error:String(e.message).slice(0,180)});}
 }
 return {schema:'jubilee.nursery.index/v1',entries,refused,authority:'none',actualInventoryOrCurrencyIssued:0};
}
export async function descendAsset({recordId,program,examples},store=workspace()){
 const {asset}=await readAsset(recordId,store);
 if(asset.kind!=='instrument')throw Error('Only a verified instrument carrier has inheritable tissue');
 return call('carrier_descend',{carrier:asset.payload,program,examples});
}
