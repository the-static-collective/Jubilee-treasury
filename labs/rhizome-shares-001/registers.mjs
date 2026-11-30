// RHIZOME SHARES 001–003; synthetic references, not legal stock or tokens.
function rhizome(events,allocation){
 const fail=m=>{throw Error(m)}, exact=(o,keys)=>{if(!o||Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))fail("Unexpected event fields")};
 const id=x=>{if(typeof x!=="string"||!/^[a-z][a-z0-9-]{0,63}$/.test(x))fail("Opaque identifier required");return x};
 const num=(x,min=0,max=100000000)=>{if(!Number.isSafeInteger(x)||x<min||x>max)fail("Invalid amount");return x};
 if(!allocation||allocation.mode!=="synthetic-only"||allocation.transferAuthorized!==false||allocation.proposedFounderTotal===null||allocation.proposedTreasurySurplus===null)fail("Allocation must be a balanced synthetic draft");
 if(allocation.eligibleReceipts!==allocation.proposedFounderTotal+allocation.otherObligations+allocation.proposedTreasurySurplus||allocation.proposedFounderTotal>Math.floor(allocation.eligibleReceipts/10))fail("Inconsistent allocation");
 if(!Array.isArray(events)||events.length>200)fail("Bounded fixture only");
 const root={founder:"founder",founderUnits:1000,steward:"steward-a",stewardUnits:9000,issuedLegalShares:0,history:[]};
 const capacities=new Map(), exchanges=new Map(), witness=new Map(), seeds=new Map(), seen=new Set(), acts=new Set();
 const fields={capacity:["resource","kind","units"],propose:["exchange","resource","recipient","units","need","mode","consideration"],affirm:["exchange"],confirm:["exchange"],withdraw:["exchange"],fulfill:["exchange","act"],witness:["exchange","act"],seed:["proposal","purpose"],endorse:["proposal"],succession:["incoming","outgoingApproval","incomingApproval","independentReview"]};
 const find=(map,key)=>{if(!map.has(key))fail("Missing parent");return map.get(key)};
 for(const e of events){
  if(!e||!Object.hasOwn(fields,e.type))fail("Unknown or forbidden transition");
  exact(e,["id","type","actor",...fields[e.type]]);id(e.id);id(e.actor);if(seen.has(e.id))fail("Duplicate event");seen.add(e.id);
  switch(e.type){
   case "capacity":id(e.resource);if(capacities.has(e.resource)||!["workshop","media","archive","storage"].includes(e.kind))fail("Unknown or duplicate capacity");capacities.set(e.resource,{owner:e.actor,kind:e.kind,total:num(e.units,1,10000),reserved:0,consumed:0});break;
   case "propose":{id(e.exchange);id(e.recipient);id(e.need);const r=find(capacities,e.resource);if(exchanges.has(e.exchange)||e.actor!==e.recipient||e.recipient===r.owner||!["gift","barter","cash"].includes(e.mode))fail("Invalid candidate");
    if(e.mode==="gift"?e.consideration!==null:typeof e.consideration!=="string")fail("Gift cannot create consideration; other modes need separate terms reference");
    if(e.consideration!==null)id(e.consideration);const units=num(e.units,1,r.total);exchanges.set(e.exchange,{resource:e.resource,provider:r.owner,recipient:e.recipient,units,need:e.need,mode:e.mode,consideration:e.consideration,state:"proposed",act:null});break;}
   case "affirm":{const x=find(exchanges,e.exchange);if(x.state!=="proposed"||e.actor!==x.provider)fail("Provider affirmation required");x.state="affirmed";break;}
   case "confirm":{const x=find(exchanges,e.exchange),r=find(capacities,x.resource);if(x.state!=="affirmed"||e.actor!==x.recipient||r.total-r.reserved-r.consumed<x.units)fail("No consent or available capacity");r.reserved+=x.units;x.state="reserved";break;}
   case "withdraw":{const x=find(exchanges,e.exchange),r=find(capacities,x.resource);if(![x.provider,x.recipient].includes(e.actor)||!["proposed","affirmed","reserved"].includes(x.state))fail("Cannot withdraw completed or foreign exchange");if(x.state==="reserved")r.reserved-=x.units;x.state="withdrawn";break;}
   case "fulfill":{const x=find(exchanges,e.exchange),r=find(capacities,x.resource);id(e.act);if(x.state!=="reserved"||e.actor!==x.provider||acts.has(e.act))fail("Reservation and unique fulfillment required");acts.add(e.act);r.reserved-=x.units;r.consumed+=x.units;x.act=e.act;x.state="reported";break;}
   case "witness":{const x=find(exchanges,e.exchange);if(x.state!=="reported"||e.actor!==x.recipient||x.act!==e.act||witness.has(e.act))fail("Independent counterparty receipt required");witness.set(e.act,{exchange:e.exchange,provider:x.provider,recipient:x.recipient,nontransferable:true});x.state="witnessed";break;}
   case "seed":id(e.proposal);if(seeds.has(e.proposal)||!["equipment","research","community-service"].includes(e.purpose))fail("Invalid seed proposal");seeds.set(e.proposal,{proposer:e.actor,purpose:e.purpose,endorsements:[]});break;
   case "endorse":{const s=find(seeds,e.proposal);if(s.endorsements.includes(e.actor))fail("Duplicate endorsement");s.endorsements.push(e.actor);break;}
   case "succession":id(e.incoming);if(e.actor!==root.steward||e.incoming===root.founder||e.incoming===root.steward||e.outgoingApproval!==true||e.incomingApproval!==true||e.independentReview!==true)fail("Missing synthetic succession approvals");root.history.push({from:root.steward,to:e.incoming});root.steward=e.incoming;break;
  }
 }
 return {mode:"synthetic-only",root,fruit:{founderTotalCompensationCents:allocation.proposedFounderTotal,otherObligationsCents:allocation.otherObligations,potentialTreasuryCents:allocation.proposedTreasurySurplus,shareDividendCents:0,transferAuthorized:false},meaning:[...exchanges.entries()],capacity:[...capacities.entries()],witness:[...witness.entries()],seed:[...seeds.entries()],commons:{pledged:false,exclusiveRightsCreated:false},legalShareIssuanceAuthorized:false,monetaryTokenCreated:false,valuation:null,authority:"HOLD — all actors, consent, fulfillment, ownership and reviews are synthetic claims"};
}

function fixture(){
 const e=[];const add=(type,actor,x)=>e.push({id:"e-"+(e.length+1),type,actor,...x});
 add("capacity","carpenter",{resource:"shop",kind:"workshop",units:4});
 add("propose","archive",{exchange:"x-1",resource:"shop",recipient:"archive",units:3,need:"repair-shelf",mode:"barter",consideration:"agreed-archive-service"});
 add("affirm","carpenter",{exchange:"x-1"});add("confirm","archive",{exchange:"x-1"});
 add("fulfill","carpenter",{exchange:"x-1",act:"act-1"});add("witness","archive",{exchange:"x-1",act:"act-1"});
 add("seed","archive",{proposal:"seed-1",purpose:"equipment"});add("endorse","carpenter",{proposal:"seed-1"});
 add("succession","steward-a",{incoming:"steward-b",outgoingApproval:true,incomingApproval:true,independentReview:true});
 return e;
}

function verify(allocation){
 const e=fixture(),r=rhizome(e,allocation),checks=[];
 const ok=(n,v)=>{if(!v)throw Error(n);checks.push(n)},reject=(n,events,a=allocation)=>{let b=false;try{rhizome(events,a)}catch{b=true}ok(n,b)};
 ok("10/90 root units conserved",r.root.founderUnits===1000&&r.root.stewardUnits===9000&&r.root.founderUnits+r.root.stewardUnits===10000);
 ok("perennial succession preserves economic split",r.root.steward==="steward-b"&&r.root.history.length===1);
 ok("founder compensation not doubled by dividends",r.fruit.founderTotalCompensationCents===10000&&r.fruit.shareDividendCents===0);
 ok("treasury remains proposal",r.fruit.potentialTreasuryCents===25000&&!r.fruit.transferAuthorized);
 ok("witness nontransferable",r.witness.length===1&&r.witness[0][1].nontransferable);
 ok("three units consumed only once",r.capacity[0][1].consumed===3&&r.capacity[0][1].reserved===0);
 ok("seed voice not payout",r.seed[0][1].endorsements.length===1&&r.valuation===null);
 ok("no ownership issuance or currency",r.root.issuedLegalShares===0&&!r.legalShareIssuanceAuthorized&&!r.monetaryTokenCreated);
 const event=(type,actor,x={})=>({id:"new-event",type,actor,...x});
 reject("no witness before fulfillment",[...e.slice(0,4),event("witness","archive",{exchange:"x-1",act:"act-1"})]);
 reject("provider cannot self-witness",[...e.slice(0,5),event("witness","carpenter",{exchange:"x-1",act:"act-1"})]);
 reject("no provider consent bypass",[...e.slice(0,2),event("confirm","archive",{exchange:"x-1"})]);
 reject("duplicate contribution",[...e,event("witness","archive",{exchange:"x-1",act:"act-1"})]);
 reject("duplicate event",[...e,e[0]]);
 reject("no automatic ownership conversion",[...e,event("issue-share","archive")]);
 reject("no commons pledge",[...e,event("pledge-commons","founder")]);
 reject("succession without independent review",[...e.slice(0,8),{...e[8],independentReview:false}]);
 reject("founder cannot unilaterally seize stewardship",[...e.slice(0,8),{...e[8],actor:"founder"}]);
 reject("no gift debt",[e[0],{...e[1],mode:"gift"}]);
 const cancel=rhizome([...e.slice(0,4),event("withdraw","archive",{exchange:"x-1"})],allocation);
 ok("withdrawal releases reservation",cancel.capacity[0][1].reserved===0&&cancel.witness.length===0);
 const second=[...e.slice(0,4),{...e[1],id:"e-10",actor:"library",recipient:"library",exchange:"x-2",units:2},{...e[2],id:"e-11",exchange:"x-2"},{...e[3],id:"e-12",actor:"library",exchange:"x-2"}];
 reject("overbooking capacity refused",second);
 reject("unknown private field",[{...e[0],privateName:"not allowed"}]);
 reject("unbalanced allocation refused",e,{...allocation,proposedTreasurySurplus:999999});
 ok("deterministic",JSON.stringify(r)===JSON.stringify(rhizome(e,allocation)));
 // Simple matched control: identical declared workshop capacity and zero cash budget; cash-only cannot cover barter candidate.
 const control={cashBudgetCents:0,cashAskCents:15000,eligible:0};control.eligible=Number(control.cashBudgetCents>=control.cashAskCents);
 ok("fixture barter allows witnessed use without a cash conversion",control.eligible===0&&r.witness.length===1&&r.valuation===null);
 return {checks,receipt:r,control:{cashOnlyEligible:control.eligible,meaningWitnessed:r.witness.length,causalClaim:false}};
}
export {rhizome,fixture,verify};
