import {createHash} from 'node:crypto';
import {canonical,call} from './engine.mjs';
import {readAsset} from './nursery.mjs';
import {workspace} from './workspace.mjs';
import {replay as replayNuCARP} from './nucarp.mjs';
const hash=x=>'sha256:'+createHash('sha256').update(canonical(x)).digest('hex');
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const digest=x=>typeof x==='string'&&/^sha256:[a-f0-9]{64}$/.test(x);
const nonneg=x=>Number.isSafeInteger(x)&&x>=0&&x<=100000000;
const pos=x=>nonneg(x)&&x>0;
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const total=xs=>xs.reduce((a,b)=>{const n=a+b;need(Number.isSafeInteger(n),'Overflow');return n;},0);
// Synthetic, replay-only reserve policy. No custody, external payment, or PENNY issuance.
export function reserveReplay({events}){
 need(Array.isArray(events)&&events.length<=100,'Bounded reserve event array required');
 let corpus=0,backing=0,project=0,received=0,spent=0,redeemed=0,loss=0;
 const claims=new Map(),expenses=new Map(),seen=new Set(),receipts=new Set(),trace=[];
 const liabilities=()=>total([...claims.values()]);
 const shortfall=()=>Math.max(0,liabilities()-backing);
 for(const e of events){
  need(e&&id(e.id)&&!seen.has(e.id),'Invalid or duplicate reserve event');seen.add(e.id);
  switch(e.type){
   case 'INTAKE':{
    need(exact(e,['id','type','externalReceipt','amountCents','corpusCents','backingCents','projectCents'])&&digest(e.externalReceipt)&&!receipts.has(e.externalReceipt)&&pos(e.amountCents)&&[e.corpusCents,e.backingCents,e.projectCents].every(nonneg)&&e.amountCents===total([e.corpusCents,e.backingCents,e.projectCents]),'Intake must partition one unique fictional receipt exactly');
    receipts.add(e.externalReceipt);received+=e.amountCents;corpus+=e.corpusCents;backing+=e.backingCents;project+=e.projectCents;break;}
   case 'ENCUMBER':{
    need(exact(e,['id','type','claim','amountCents'])&&id(e.claim)&&!claims.has(e.claim)&&pos(e.amountCents),'Invalid backing commitment');
    need(shortfall()===0&&e.amountCents<=backing-liabilities(),'Insufficient uncommitted backing or shortfall freeze');
    claims.set(e.claim,e.amountCents);break;}
   case 'REDEEM':{
    need(exact(e,['id','type','claim','amountCents','holderAccepts','stewardAccepts'])&&id(e.claim)&&pos(e.amountCents)&&e.holderAccepts===true&&e.stewardAccepts===true,'Explicit synthetic redemption acceptance required');
    need(shortfall()===0&&claims.has(e.claim)&&claims.get(e.claim)>=e.amountCents,'Frozen or insufficient claim');
    claims.set(e.claim,claims.get(e.claim)-e.amountCents);backing-=e.amountCents;redeemed+=e.amountCents;break;}
   case 'LOSS':{
    need(exact(e,['id','type','amountCents','reviewer'])&&id(e.reviewer)&&pos(e.amountCents)&&e.amountCents<=backing,'Invalid separately declared backing loss');
    backing-=e.amountCents;loss+=e.amountCents;break;}
   case 'FABRICATE':{
    need(exact(e,['id','type','project','amountCents','creator','sponsor'])&&id(e.project)&&id(e.creator)&&id(e.sponsor)&&e.creator!==e.sponsor&&pos(e.amountCents)&&!expenses.has(e.project),'Invalid project expense');
    need(project>=e.amountCents,'Project funds exhausted; corpus and backing inaccessible');
    project-=e.amountCents;spent+=e.amountCents;expenses.set(e.project,{project:e.project,costCents:e.amountCents,creator:e.creator,sponsor:e.sponsor,eventId:e.id});break;}
   default:throw Error('Unsupported reserve event');
  }
  need(received===total([corpus,backing,project,spent,redeemed,loss]),'Reserve conservation failure');
  trace.push({eventId:e.id,corpus,backing,project,liabilities:liabilities(),shortfall:shortfall()});
 }
 return {schema:'jubilee.photosynthesis.reserve/v1',mode:'SYNTHETIC_RESEARCH',authority:'none',scenarioId:hash(events),receivedCents:received,corpusCents:corpus,backingCents:backing,projectRemainingCents:project,projectSpentCents:spent,redeemedCents:redeemed,declaredLossCents:loss,liabilitiesCents:liabilities(),uncommittedBackingCents:Math.max(0,backing-liabilities()),shortfallCents:shortfall(),backingFrozen:shortfall()>0,claims:[...claims].map(([claim,amountCents])=>({claim,amountCents})),expenses:[...expenses.values()],trace,actualFundsMoved:0,actualClaimsIssued:0};
}
export function fixture(recordId){
 need(digest(recordId),'Select a saved native nursery artifact');
 return {season:'Jubilee-001',reserveEvents:[
 {id:'intake',type:'INTAKE',externalReceipt:'sha256:'+'1'.repeat(64),amountCents:1600,corpusCents:1000,backingCents:300,projectCents:300},
 {id:'backing',type:'ENCUMBER',claim:'fictional-claim',amountCents:200},
 {id:'fabrication',type:'FABRICATE',project:'story-card',amountCents:200,creator:'maker',sponsor:'sponsor'}
 ],offerings:[{recordId,project:'story-card',offer:'card-access',provider:'workshop',reviewer:'independent-reviewer',slots:6,creatorUnits:3,sponsorUnits:2}],activity:[
 {id:'gift',type:'CIRCULATE',offer:'card-access',from:'sponsor',to:'neighbor',quantity:1,senderAccepts:true,recipientAccepts:true},
 {id:'use',type:'USE',offer:'card-access',holder:'neighbor',quantity:1,providerAccepts:true,holderAccepts:true}
 ]};
}
// The first native crossing supports one known digital artifact family only.
// Rebuild from source, compare bytes, then exercise the access policy in replay.
export async function photosynthesis(spec,store=workspace()){
 need(exact(spec,['season','reserveEvents','offerings','activity'])&&id(spec.season)&&Array.isArray(spec.offerings)&&spec.offerings.length>=1&&spec.offerings.length<=4&&Array.isArray(spec.activity)&&spec.activity.length<=50,'Invalid photosynthesis scenario');
 const reserve=reserveReplay({events:spec.reserveEvents});
 const seenProjects=new Set(),seenArtifacts=new Set(),deliverables=new Map(),events=[];
 // Fresh source execution is required; imported receipts alone cannot manifest.
 const native=await call('nursery_rehearse');
 need(native.status==='COMPUTED','Native GRAFT rebuild '+native.status+': '+native.error);
 for(const o of spec.offerings){
  need(exact(o,['recordId','project','offer','provider','reviewer','slots','creatorUnits','sponsorUnits'])&&digest(o.recordId)&&[o.project,o.offer,o.provider,o.reviewer].every(id)&&pos(o.slots)&&o.slots<=20&&pos(o.creatorUnits)&&pos(o.sponsorUnits)&&!seenProjects.has(o.project)&&!deliverables.has(o.offer),'Invalid offering');
  const expense=reserve.expenses.find(e=>e.project===o.project);need(expense,'No separately funded fabrication project');
  const {asset}=await readAsset(o.recordId,store);
  need(asset.kind==='artifact'&&asset.inspection==='BYTES_MATCH_ONLY','Select a held GRAFT cultural artifact');
  const packet=native.result.packet;
  need(canonical(asset.payload)===canonical(packet),'Fresh native artifact differs from held source');
  const artifactDigest=packet.receipt.artifactDigestSha256;
  need(!seenArtifacts.has(artifactDigest),'Same native artifact cannot manifest twice in this cut');
  seenArtifacts.add(artifactDigest);seenProjects.add(o.project);
  events.push({id:'fabricate-'+events.length,type:'FABRICATE',project:o.project,costCents:expense.costCents,creator:expense.creator,sponsor:expense.sponsor});
  events.push({id:'manifest-'+events.length,type:'MANIFEST',project:o.project,offer:o.offer,capacityKey:'artifact-'+artifactDigest.slice(0,48),evidenceRef:'sha256:'+artifactDigest,resource:'offline-story-card',unit:'access-copy',quantity:o.slots,provider:o.provider,reviewer:o.reviewer});
  events.push({id:'spawn-'+events.length,type:'SPAWN',offer:o.offer,creatorUnits:o.creatorUnits,sponsorUnits:o.sponsorUnits});
  deliverables.set(o.offer,{assetId:asset.assetId,sourceReceiptId:asset.sourceReceiptId,nativeReceiptId:native.receiptId,artifactDigest,html:packet.html,slotQuota:o.slots});
 }
 need(spec.activity.every(e=>e&&['CIRCULATE','USE','CLOSE'].includes(e.type)),'Activity cannot fabricate or manufacture capacity');
 // Replay exact admitted project expenses; unrelated spending remains in the reserve view.
 const funded=total(reserve.expenses.filter(e=>seenProjects.has(e.project)).map(e=>e.costCents));
 const nucarp=replayNuCARP({season:spec.season,corpusCents:reserve.corpusCents,projectBudgetCents:funded,events:[...events,...spec.activity]});
 const deliveries=spec.activity.filter(e=>e.type==='USE').map(e=>{const d=deliverables.get(e.offer);return {eventId:e.id,offer:e.offer,holder:e.holder,quantity:e.quantity,artifactDigest:d.artifactDigest,html:d.html,deliveryStatus:'LOCAL_RESPONSE_BYTES_ONLY'};});
 return {schema:'jubilee.photosynthesis.crossing/v1',mode:'SYNTHETIC_RESEARCH',authority:'none',reserve,nucarp,manifestations:[...deliverables].map(([offer,{html,...d}])=>({offer,...d,nativeArtifactRebuilt:true,slotQuotaEvidence:'DECLARED_SYNTHETIC_PROVIDER_QUOTA_NOT_MEASURED_THROUGHPUT'})),deliveries,actualFundsMoved:0,actualCurrencyIssued:0,actualRemoteDeliveries:0,actualPhysicalOutput:0,disposition:'HOLD',limitations:['External receipts and backing claims are fictional inputs, not verified custody','Native construction establishes software artifact bytes only','Access slots are a proposed local distribution policy, not measured physical capacity or general redemption rights','One replay is not a live shared ledger; duplicate detection is cut-local','No automatic backing release or PENNY issuance']};
}
