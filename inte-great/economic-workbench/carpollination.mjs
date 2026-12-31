import {createHash} from 'node:crypto';
import {canonical} from './engine.mjs';
import {workspace} from './workspace.mjs';
import {readAsset,plant,listAssets} from './nursery.mjs';
const sha=x=>'sha256:'+createHash('sha256').update(canonical(x)).digest('hex');
const key=x=>typeof x==='string'&&/^sha256:[a-f0-9]{64}$/.test(x);
const alias=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const kinds=['instrument','artifact','recipe','method'];
const bounded=(x,limit)=>{if(Buffer.byteLength(canonical(x))>limit)throw Error('Packet budget exceeded');};
function envelope(body){return {...body,packetId:sha(body)};}
function check(p,schema,limit){
 bounded(p,limit);if(!p||p.schema!==schema||p.authority!=='none'||p.disposition!=='HOLD')throw Error('Unexpected held packet');
 const {packetId,...body}=p;if(packetId!==sha(body))throw Error('Packet digest mismatch');return body;
}
export async function offer({settlement,recordIds},store=workspace()){
 if(!alias(settlement)||!Array.isArray(recordIds)||recordIds.length<1||recordIds.length>8||new Set(recordIds).size!==recordIds.length||!recordIds.every(key))throw Error('Explicit settlement alias and 1-8 distinct records required');
 const entries=[];
 for(const recordId of recordIds){
  const {asset:a}=await readAsset(recordId,store);
  // Only explicitly selected summaries, not receipt inputs or private workspace listings.
  const traits=a.kind==='instrument'?{tokens:a.payload.request.program.tokens,inputs:a.payload.request.program.inputs,result:a.payload.proof.specimen.plan.result}:a.kind==='recipe'?{inputs:a.payload.recipe.inputs,outputs:a.payload.recipe.outputs}:a.kind==='method'?{desiredOutput:a.payload.candidate.desiredOutput}: {format:'offline-html'};
  entries.push({assetId:a.assetId,kind:a.kind,description:a.description,inspection:a.inspection,traits,sourceReceiptId:a.sourceReceiptId,parentCarrierId:a.parentCarrierId});
 }
 const body={schema:'jubilee.carpollination.offer/v1',settlement,entries,authority:'none',disposition:'HOLD',identityAuthenticated:false};
 bounded(body,65536);return envelope(body);
}
export async function discover({offer:remote,needs},store=workspace()){
 check(remote,'jubilee.carpollination.offer/v1',65536);
 if(!alias(remote.settlement)||!Array.isArray(remote.entries)||remote.entries.length>8||!Array.isArray(needs)||needs.length<1||needs.length>16)throw Error('Invalid offer or needs');
 const local=(await listAssets({},store)).entries;
 const matches=[];
 for(const n of needs){
  if(!n||!alias(n.id)||!kinds.includes(n.kind)||typeof n.query!=='string'||n.query.length<1||n.query.length>120)throw Error('Invalid need');
  for(const e of remote.entries){
   if(!key(e.assetId)||!kinds.includes(e.kind)||typeof e.description!=='string'||!e.traits)throw Error('Invalid advertised asset');
   if(e.kind===n.kind&&canonical(e.traits).toLowerCase().includes(n.query.toLowerCase())&&!local.some(a=>a.assetId===e.assetId))matches.push({needId:n.id,assetId:e.assetId,kind:e.kind,reason:'Text match on advertised traits; suitability not established',disposition:'HOLD'});
  }
 }
 return {schema:'jubilee.carpollination.discovery/v1',offerId:remote.packetId,matches,authority:'none',disposition:'HOLD',actualExchange:0};
}
export async function exportAssets({offer:advertised,recordIds,destination},store=workspace()){
 check(advertised,'jubilee.carpollination.offer/v1',65536);
 if(!alias(advertised.settlement)||!alias(destination)||destination===advertised.settlement||!Array.isArray(recordIds)||recordIds.length<1||recordIds.length>4||new Set(recordIds).size!==recordIds.length||!recordIds.every(key))throw Error('Invalid explicit export selection');
 const entries=[];
 for(const id of recordIds){
  const {asset,receipt}=await readAsset(id,store);
  if(!advertised.entries.some(a=>a.assetId===asset.assetId&&a.sourceReceiptId===receipt.receiptId))throw Error('Asset not included in offer');
  entries.push({asset,receipt});
 }
 const body={schema:'jubilee.carpollination.transfer/v1',source:advertised.settlement,destination,offerId:advertised.packetId,entries,authority:'none',disposition:'HOLD',ownershipTransferred:false,exclusiveStockTransferred:false};
 bounded(body,4*1024*1024);return envelope(body);
}
export async function receive({packet,settlement},store=workspace()){
 check(packet,'jubilee.carpollination.transfer/v1',4*1024*1024);
 if(!alias(settlement)||packet.destination!==settlement||!alias(packet.source)||packet.source===settlement||!key(packet.offerId)||packet.ownershipTransferred!==false||packet.exclusiveStockTransferred!==false||!Array.isArray(packet.entries)||packet.entries.length<1||packet.entries.length>4)throw Error('Unexpected destination or transfer semantics');
 // Validate all entries without touching destination, then persist independently derived records.
 const staged=[];
 const scratch={save(kind,value,title){staged.push({kind,value,title});return {id:null};}};
 const seen=new Set();
 for(const e of packet.entries){
  if(!e?.asset||!e.receipt||seen.has(e.asset.assetId))throw Error('Invalid or repeated entry');
  seen.add(e.asset.assetId);
  const v=await plant({receipt:e.receipt,kind:e.asset.kind,selection:e.asset.selection??undefined},scratch);
  if(canonical(v.asset)!==canonical(e.asset))throw Error('Independent derivation mismatch');
 }
 const imported=[];
 for(const e of staged){const record=store.save(e.kind,e.value,e.title);imported.push({recordId:record.id,assetId:e.value.asset.assetId});}
 const body={schema:'jubilee.carpollination.reception/v1',transferId:packet.packetId,source:packet.source,destination:settlement,imported,authority:'none',disposition:'HOLD',senderAuthenticated:false,importedExecutableRun:false,actualCurrencyIssued:0};
 const receipt=envelope(body);
 const local=store.save('crossing',receipt,receipt.packetId);
 return {receipt,recordId:local.id};
}
