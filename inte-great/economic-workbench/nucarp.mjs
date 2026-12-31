import {createHash} from 'node:crypto';
import {canonical} from './engine.mjs';
const hash=x=>'sha256:'+createHash('sha256').update(canonical(x)).digest('hex');
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const pos=x=>Number.isSafeInteger(x)&&x>0&&x<=1000000;
const require=(ok,msg)=>{if(!ok)throw Error(msg);};
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const sum=xs=>xs.reduce((a,b)=>{const c=a+b;require(Number.isSafeInteger(c),'Overflow');return c;},0);
// New research policy, not recovered NuCARP canon. A unit is one synthetic reserved
// access slot in a specific offer/season, NOT a generic claim on network output.
export function replay(spec){
 require(exact(spec,['season','corpusCents','projectBudgetCents','events']),'Explicit season, corpus, separate project budget and events required');
 require(id(spec.season)&&Number.isSafeInteger(spec.corpusCents)&&spec.corpusCents>=0&&spec.corpusCents<=100000000&&Number.isSafeInteger(spec.projectBudgetCents)&&spec.projectBudgetCents>=0&&spec.projectBudgetCents<=100000000&&Array.isArray(spec.events)&&spec.events.length<=100,'Invalid lab bounds');
 let budget=spec.projectBudgetCents;const projects=new Map(),offers=new Map(),seen=new Set(),evidence=new Set(),capacityKeys=new Set(),trace=[];
 const offerFor=k=>{const v=offers.get(k);require(v,'Unknown offer');return v;};
 const balance=(o,k)=>o.holders.get(k)??0;
 const grant=(o,k,n)=>o.holders.set(k,balance(o,k)+n);
 const deduct=(o,k,n)=>{require(balance(o,k)>=n,'Insufficient active access units');grant(o,k,-n);};
 function check(){
 for(const o of offers.values()){
 const outstanding=sum([...o.holders.values()]);
 require(outstanding===o.issued-o.used-o.expired&&o.issued<=o.capacity&&outstanding>=0&&o.used<=o.capacity,'Conservation violation');
 }
 }
 for(const e of spec.events){
 require(e&&id(e.id)&&!seen.has(e.id),'Duplicate or invalid event');seen.add(e.id);
 switch(e.type){
 case 'FABRICATE':{
 require(exact(e,['id','type','project','costCents','creator','sponsor'])&&id(e.project)&&id(e.creator)&&id(e.sponsor)&&e.creator!==e.sponsor&&pos(e.costCents)&&!projects.has(e.project),'Invalid fabrication');
 require(budget>=e.costCents,'Separate fabrication budget exhausted; corpus inaccessible');
 budget-=e.costCents;projects.set(e.project,{creator:e.creator,sponsor:e.sponsor,costCents:e.costCents});break;}
 case 'MANIFEST':{
 require(exact(e,['id','type','project','offer','capacityKey','evidenceRef','resource','unit','quantity','provider','reviewer'])&&[e.project,e.offer,e.capacityKey,e.resource,e.unit,e.provider,e.reviewer].every(id)&&typeof e.evidenceRef==='string'&&/^sha256:[a-f0-9]{64}$/.test(e.evidenceRef)&&pos(e.quantity),'Invalid manifestation');
 require(projects.has(e.project)&&!offers.has(e.offer)&&!evidence.has(e.evidenceRef)&&!capacityKeys.has(e.capacityKey)&&e.provider!==e.reviewer&&e.reviewer!==projects.get(e.project).creator&&e.reviewer!==projects.get(e.project).sponsor,'Duplicate capacity/evidence or missing independent fixture reviewer');
 evidence.add(e.evidenceRef);capacityKeys.add(e.capacityKey);
 offers.set(e.offer,{project:e.project,capacityKey:e.capacityKey,evidenceRef:e.evidenceRef,resource:e.resource,unit:e.unit,provider:e.provider,reviewer:e.reviewer,capacity:e.quantity,issued:0,used:0,expired:0,closed:false,holders:new Map()});break;}
 case 'SPAWN':{
 require(exact(e,['id','type','offer','creatorUnits','sponsorUnits'])&&pos(e.creatorUnits)&&pos(e.sponsorUnits),'Explicit creator and sponsor allocation required');
 const o=offerFor(e.offer),p=projects.get(o.project),n=e.creatorUnits+e.sponsorUnits;
 require(!o.closed&&o.issued===0&&n<=o.capacity,'Already spawned, closed or exceeds manifested offer');
 o.issued=n;grant(o,p.creator,e.creatorUnits);grant(o,p.sponsor,e.sponsorUnits);break;}
 case 'CIRCULATE':{
 require(exact(e,['id','type','offer','from','to','quantity','senderAccepts','recipientAccepts'])&&id(e.from)&&id(e.to)&&e.from!==e.to&&pos(e.quantity)&&e.senderAccepts===true&&e.recipientAccepts===true,'Explicit synthetic mutual acceptance required');
 const o=offerFor(e.offer);require(!o.closed,'Season offer closed');deduct(o,e.from,e.quantity);grant(o,e.to,e.quantity);break;}
 case 'USE':{
 require(exact(e,['id','type','offer','holder','quantity','providerAccepts','holderAccepts'])&&id(e.holder)&&pos(e.quantity)&&e.providerAccepts===true&&e.holderAccepts===true,'Explicit synthetic delivery acceptance required');
 const o=offerFor(e.offer);require(!o.closed,'Season offer closed');deduct(o,e.holder,e.quantity);o.used+=e.quantity;break;}
 case 'CLOSE':{
 require(exact(e,['id','type','offer','acknowledgedExpiry'])&&e.acknowledgedExpiry===true,'Explicit fixture expiry terms required');
 const o=offerFor(e.offer);require(!o.closed,'Already closed');o.expired=sum([...o.holders.values()]);o.holders.clear();o.closed=true;break;}
 default:throw Error('Unsupported event');
 }
 check();trace.push({eventId:e.id,type:e.type,budgetRemainingCents:budget,offers:offers.size});
 }
 const result=[...offers.entries()].map(([offer,o])=>({...o,offer,holders:Object.fromEntries(o.holders),outstanding:sum([...o.holders.values()])}));
 return {schema:'jubilee.nucarp.lab/v1',mode:'SYNTHETIC_RESEARCH',authority:'none',season:spec.season,scenarioId:hash(spec),policy:'offer-specific-access-slot-v1',corpusCents:spec.corpusCents,projectBudgetCents:spec.projectBudgetCents,projectSpentCents:spec.projectBudgetCents-budget,projectRemainingCents:budget,offers:result,trace,actualCurrencyIssued:0,actualFundsMoved:0,actualPhysicalOutput:0,notes:['Synthetic declared capacity and acceptances, not independently witnessed facts','One offer unit is one reserved typed access slot; no universal exchange rate or promise of corpus redemption','No automatic issuance from GGC, crowdfunding, receipt hashes or copied instruments','No yield, interest, guarantee, or leverage from corpus','Season close is a candidate policy; real expiry rights and seven-year transitions unresolved']};
}
export function fixture(){
 return {season:'Jubilee-001',corpusCents:1000,projectBudgetCents:300,events:[
 {id:'fabricate',type:'FABRICATE',project:'print-kit',costCents:200,creator:'maker',sponsor:'sponsor'},
 {id:'manifest',type:'MANIFEST',project:'print-kit',offer:'print-session',capacityKey:'unique-session-batch',evidenceRef:'sha256:'+'a'.repeat(64),resource:'print-session',unit:'session',quantity:6,provider:'workshop',reviewer:'independent-reviewer'},
 {id:'spawn',type:'SPAWN',offer:'print-session',creatorUnits:3,sponsorUnits:2},
 {id:'gift',type:'CIRCULATE',offer:'print-session',from:'sponsor',to:'neighbor',quantity:1,senderAccepts:true,recipientAccepts:true},
 {id:'use',type:'USE',offer:'print-session',holder:'neighbor',quantity:1,providerAccepts:true,holderAccepts:true}
 ]};
}
