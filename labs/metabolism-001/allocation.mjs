// METABOLISM 001 — synthetic allocation worksheet, no transfers.
function allocate(s){
 const fail=m=>{throw Error(m)}, cents=x=>{if(!Number.isSafeInteger(x)||x<0||x>1e8)fail("Invalid cents");return x};
 const exact=(o,k)=>{if(!o||Object.keys(o).length!==k.length||k.some(x=>!Object.hasOwn(o,x)))fail("Unexpected fields")};
 exact(s,["settledReceipts","excludedFunds","refundsAndFees","requiredFounderCompensation","obligations","reviewed"]);
 for(const k of ["settledReceipts","excludedFunds","refundsAndFees","requiredFounderCompensation"])cents(s[k]);
 if(s.excludedFunds+s.refundsAndFees>s.settledReceipts)fail("Exclusions exceed receipts");
 if(typeof s.reviewed!=="boolean"||!Array.isArray(s.obligations)||s.obligations.length>200)fail("Invalid scenario");
 const ids=new Set(),types=["other-labor","reimbursement","operations","tax-and-debt","protected-reserve"];
 let required=0;const breakdown=Object.fromEntries(types.map(t=>[t,0]));
 for(const o of s.obligations){exact(o,["id","type","amount"]);if(typeof o.id!=="string"||!/^[a-z][a-z0-9-]{0,63}$/.test(o.id)||ids.has(o.id)||!types.includes(o.type))fail("Invalid or duplicate obligation");ids.add(o.id);required+=cents(o.amount);breakdown[o.type]+=o.amount;}
 const eligible=s.settledReceipts-s.excludedFunds-s.refundsAndFees,target=Math.floor(eligible/10),minimum=s.requiredFounderCompensation;
 const shortfall=Math.max(0,required+minimum-eligible),exception=minimum>target;
 const founder=shortfall||exception?null:Math.min(target,eligible-required);
 const remainder=founder===null?null:eligible-required-founder;
 return {mode:"synthetic-only",eligibleReceipts:eligible,founderTarget:target,requiredFounderCompensation:minimum,otherObligations:required,breakdown,unfundedRequired:shortfall,compensationException:exception,proposedFounderTotal:founder,proposedTreasurySurplus:remainder,status:shortfall?"HOLD — unfunded obligations":exception?"HOLD — required founder pay exceeds voluntary target":!s.reviewed?"HOLD — independent review required":"DRAFT — no transfer authority",transferAuthorized:false};
}

function fixture(){return {settledReceipts:100000,excludedFunds:0,refundsAndFees:0,requiredFounderCompensation:0,obligations:[{id:"hosting",type:"operations",amount:20000},{id:"collaborator",type:"other-labor",amount:35000},{id:"reserve",type:"protected-reserve",amount:10000}],reviewed:false}}

function verify(){
 const f=fixture(),r=allocate(f),checks=[];const ok=(n,v)=>{if(!v)throw Error(n);checks.push(n)},reject=(n,s)=>{let b=false;try{allocate(s)}catch{b=true}ok(n,b)};
 ok("10 percent total founder compensation",r.proposedFounderTotal===10000);
 ok("surplus after other obligations",r.proposedTreasurySurplus===25000);
 ok("conservation",r.eligibleReceipts===r.proposedFounderTotal+r.otherObligations+r.proposedTreasurySurplus);
 ok("required founder pay included not added",allocate({...f,requiredFounderCompensation:8000}).proposedFounderTotal===10000);
 ok("required pay above cap held",allocate({...f,requiredFounderCompensation:11000}).compensationException&&allocate({...f,requiredFounderCompensation:11000}).proposedTreasurySurplus===null);
 const tight=allocate({...f,obligations:[{id:"cost",type:"operations",amount:95000}]});
 ok("liquidity reduces voluntary target",tight.proposedFounderTotal===5000&&tight.proposedTreasurySurplus===0);
 const loss=allocate({...f,obligations:[{id:"cost",type:"operations",amount:110000}]});
 ok("loss blocks distributions",loss.unfundedRequired===10000&&loss.proposedFounderTotal===null&&loss.proposedTreasurySurplus===null);
 const x=allocate({...f,excludedFunds:20000,refundsAndFees:5000,obligations:[]});
 ok("restricted and pass-through excluded",x.eligibleReceipts===75000&&x.proposedFounderTotal===7500);
 ok("zero income zero share",allocate({...f,settledReceipts:0,obligations:[]}).proposedFounderTotal===0);
 ok("round down to cents",allocate({...f,settledReceipts:19,obligations:[]}).proposedFounderTotal===1);
 ok("review never authorizes transfer",!allocate({...f,reviewed:true}).transferAuthorized);
 reject("duplicate obligation refused",{...f,obligations:[f.obligations[0],f.obligations[0]]});
 reject("no extra salary category",{...f,obligations:[{id:"salary",type:"founder-bonus",amount:1}]});
 reject("invalid exclusions",{...f,excludedFunds:100001});
 reject("negative expense",{...f,obligations:[{id:"cost",type:"operations",amount:-1}]});
 ok("deterministic",JSON.stringify(r)===JSON.stringify(allocate(f)));
 return {checks,receipt:r};
}
export {allocate,fixture,verify};
console.log(JSON.stringify(verify(),null,2));
