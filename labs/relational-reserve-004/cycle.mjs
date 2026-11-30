// Relational Reserve — synthetic proposal, not actual settlement.
function fixture(){
 const actors=["carpenter","archive","church","studio"].map(id=>({id,selfGoal:"synthetic local need"}));
 const legs=[{id:"shelf",provider:"carpenter",recipient:"archive",kind:"workshop",need:"repair-shelf",slot:"day-1"},{id:"catalog",provider:"archive",recipient:"church",kind:"archive",need:"catalog-records",slot:"day-2"},{id:"room",provider:"church",recipient:"studio",kind:"storage",need:"gathering-space",slot:"day-3"},{id:"recording",provider:"studio",recipient:"carpenter",kind:"media",need:"record-song",slot:"day-4"}];
 const assets=legs.map(l=>({id:l.id,ownerId:l.provider,kind:l.kind,titleVerified:false,collateralFreeAssumed:true,useSlots:[l.slot],maxConcurrentUses:1,transferTitleAllowed:false}));
 const opportunities=legs.map(l=>({id:l.id,method:"use-access",assetId:l.id,slot:l.slot,actors:[l.provider,l.recipient],declaredNetBenefits:{[l.provider]:2,[l.recipient]:3},proposedCashCents:0,cashPayer:null,optionalityProtected:true,impact:{people:1,planet:0,evidence:"unverified-scenario",basis:"fictional use"},permissions:{ownerWillingToNegotiate:true,otherPartiesWillingToNegotiate:true},safeguards:["owner-retains-title","bounded-use-window"],note:"conditional cycle proposal, no real authority"}));
 return {legs,actors,assets,opportunities};
}

function replayCycle(f,engines,{consents=[],performed=[],acknowledged=[],withdrawn=[]}={}){
 const {deal,rhizome,metabolism}=engines;
 if(f.legs.length!==4||new Set(f.legs.map(x=>x.id)).size!==4||new Set(f.legs.map(x=>x.provider)).size!==4||f.legs.some(l=>!f.legs.some(r=>r.provider===l.recipient)))throw Error("Not bounded four-party cycle");
 const plan=deal.composeMutualDeals({actors:f.actors,assets:f.assets,opportunities:f.opportunities},{maxAgreements:4});
 const available=plan.paretoFrontier.some(x=>x.dealIds.length===4&&f.legs.every(l=>x.dealIds.includes(l.id)));
 const parties=f.actors.map(a=>a.id);for(const [name,arr,allowed] of [["consent",consents,parties],["performance",performed,f.legs.map(x=>x.id)],["acknowledgment",acknowledged,f.legs.map(x=>x.id)],["withdrawal",withdrawn,parties]]){if(!Array.isArray(arr)||new Set(arr).size!==arr.length||arr.some(x=>!allowed.includes(x)))throw Error("Invalid "+name)}
 if(acknowledged.some(x=>!performed.includes(x)))throw Error("No receipt before performance");
 const admitted=available&&parties.every(p=>consents.includes(p))&&withdrawn.length===0;
 if(!admitted&&(performed.length||acknowledged.length))throw Error("No performance before full admission");
 const e=[];const add=(type,actor,x)=>e.push({id:"event-"+(e.length+1),type,actor,...x});
 if(admitted){
 for(const l of f.legs){add("capacity",l.provider,{resource:l.id,kind:l.kind,units:1});add("propose",l.recipient,{exchange:"x-"+l.id,resource:l.id,recipient:l.recipient,units:1,need:l.need,mode:"barter",consideration:"cycle-terms"});add("affirm",l.provider,{exchange:"x-"+l.id});add("confirm",l.recipient,{exchange:"x-"+l.id});}
 for(const l of f.legs){if(performed.includes(l.id))add("fulfill",l.provider,{exchange:"x-"+l.id,act:"act-"+l.id});if(acknowledged.includes(l.id))add("witness",l.recipient,{exchange:"x-"+l.id,act:"act-"+l.id});}
 }
 const allocation=metabolism.allocate({...metabolism.fixture(),settledReceipts:0,obligations:[]});
 const r=rhizome.rhizome(e,allocation);
 return {syntheticOnly:true,planCandidate:available,admitted,recordedPerformance:r.meaning.filter(x=>["reported","witnessed"].includes(x[1].state)).length,acknowledgedLegs:r.witness.length,remainingLegs:4-r.witness.length,status:!admitted?"HOLD — no complete consent":r.witness.length===4?"ALL LEGS ACKNOWLEDGED — synthetic only":"PARTIAL — obligations unresolved",cashMovedCents:0,financialAssetValue:null,sharesIssued:0,legalSettlement:false,treasuryTransferAuthorized:false,capacity:r.capacity,held:plan.declinedOrHeld};
}

function verify(engines){
 const f=fixture(),parties=f.actors.map(a=>a.id),legs=f.legs.map(l=>l.id),checks=[];
 const ok=(n,v)=>{if(!v)throw Error(n);checks.push(n)},reject=(n,fn)=>{let b=false;try{fn()}catch{b=true}ok(n,b)};
 const none=replayCycle(f,engines),full=replayCycle(f,engines,{consents:parties,performed:legs,acknowledged:legs});
 ok("original Dealweaver found four-leg candidate",none.planCandidate);
 ok("candidate not consent",!none.admitted&&none.acknowledgedLegs===0);
 ok("missing party holds",!replayCycle(f,engines,{consents:parties.slice(0,3)}).admitted);
 ok("withdrawal before admission holds",!replayCycle(f,engines,{consents:parties,withdrawn:["church"]}).admitted);
 reject("unadmitted performance refused",()=>replayCycle(f,engines,{consents:parties.slice(0,3),performed:["shelf"]}));
 reject("receipt before fulfillment refused",()=>replayCycle(f,engines,{consents:parties,acknowledged:["shelf"]}));
 const partial=replayCycle(f,engines,{consents:parties,performed:legs.slice(0,2),acknowledged:["shelf"]});
 ok("partial performance not settlement",partial.recordedPerformance===2&&partial.acknowledgedLegs===1&&partial.remainingLegs===3&&!partial.legalSettlement);
 ok("all four independent receipts",full.acknowledgedLegs===4&&full.remainingLegs===0);
 ok("capacity used once",full.capacity.every(x=>x[1].consumed===1&&x[1].reserved===0));
 ok("no financial asset or shares",full.financialAssetValue===null&&full.sharesIssued===0&&full.cashMovedCents===0);
 ok("no legal settlement or treasury authority",!full.legalSettlement&&!full.treasuryTransferAuthorized);
 const refused=JSON.parse(JSON.stringify(f));refused.opportunities[0].permissions.ownerWillingToNegotiate=false;
 ok("donor refusal prevents full plan",!replayCycle(refused,engines,{consents:parties}).planCandidate);
 reject("duplicate receipt refused",()=>replayCycle(f,engines,{consents:parties,performed:legs,acknowledged:["shelf","shelf"]}));
 ok("deterministic replay",JSON.stringify(full)===JSON.stringify(replayCycle(f,engines,{consents:parties,performed:legs,acknowledged:legs})));
 const bilateral=f.legs.filter(l=>f.legs.some(r=>r.provider===l.recipient&&r.recipient===l.provider)).length;
 ok("no bilateral barter route in ring",bilateral===0);
 return {checks,receipt:full,partial,control:{bilateralReciprocalLegs:bilateral,cycleAcknowledgedLegs:full.acknowledgedLegs,syntheticOnly:true}};
}
export {fixture,replayCycle,verify};
