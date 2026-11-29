// OPEN RECIPE 002 — isolated synthetic protocol specimen; no production, payment, safety, or legal authority.
function openRecipeLab(events) {
  const recipes=new Map(), orders=new Map(), gifts=new Map(), ids=new Set();
  let soil=0;
  const fail=m=>{throw new Error(m)};
  const exact=(x,keys)=>{if(!x||typeof x!=="object"||Array.isArray(x)||Object.keys(x).length!==keys.length||keys.some(k=>!Object.prototype.hasOwnProperty.call(x,k)))fail("Unexpected fields");};
  const id=x=>{if(typeof x!=="string"||!/^[a-z][a-z0-9-]{0,63}$/.test(x))fail("Invalid synthetic identifier");return x};
  const cents=x=>{if(!Number.isSafeInteger(x)||x<0||x>100000000)fail("Invalid cents");return x};
  const sum=(a,b)=>{const n=a+b;if(!Number.isSafeInteger(n))fail("Overflow");return n};
  const lookup=(m,k)=>{if(!m.has(k))fail("Missing parent");return m.get(k)};
  const fields={
    seed:["event","type","recipe","revision","previous","category","permission","consent","review","method"],
    offer:["event","type","order","recipe","variant","price"],
    accept:["event","type","order"],
    decline:["event","type","order"],
    fulfill:["event","type","order","cost"],
    payment:["event","type","order","amount"],
    soil:["event","type","order","amount","authorized"],
    gift:["event","type","gift","description"],
    feedback:["event","type","order","opennessMattered"]
  };
  for(const e of events){
    if(!e||!Object.prototype.hasOwnProperty.call(fields,e.type))fail("Unknown transition");
    exact(e,fields[e.type]);id(e.event);if(ids.has(e.event))fail("Duplicate event");ids.add(e.event);
    if(e.type==="seed"){
      id(e.recipe);if(!Number.isSafeInteger(e.revision)||e.revision<1)fail("Bad revision");
      // This experimental public carrier intentionally supports only a synthetic paper craft.
      if(e.category!=="paper-craft"||e.permission!=="CC0"||e.consent!==true||e.review!=="synthetic-cleared"||e.method!=="fold-paper-bookmark")fail("HOLD: unsupported category, rights, consent or review");
      const key=e.recipe+"@"+e.revision;
      if(recipes.has(key))fail("Duplicate revision");
      if(e.revision===1?e.previous!==null:e.previous!==e.recipe+"@"+(e.revision-1)||!recipes.has(e.previous))fail("Broken lineage");
      recipes.set(key,{recipe:e.recipe,revision:e.revision,previous:e.previous,category:e.category,permission:e.permission,method:e.method});continue;
    }
    if(e.type==="gift"){
      id(e.gift);if(gifts.has(e.gift)||e.description!=="voluntary-demonstration")fail("Bad gift");
      gifts.set(e.gift,true);continue;
    }
    if(e.type==="offer"){
      id(e.order);lookup(recipes,e.recipe);if(orders.has(e.order)||!["control","open"].includes(e.variant))fail("Invalid offer");
      if(cents(e.price)===0)fail("Gift must use separate path");
      orders.set(e.order,{recipe:e.recipe,variant:e.variant,price:e.price,state:"offered",paid:0,cost:0,soil:0,feedback:null});continue;
    }
    const o=lookup(orders,e.order);
    if(e.type==="accept"||e.type==="decline"){
      if(o.state!=="offered")fail("Offer already resolved");
      o.state=e.type==="accept"?"accepted":"declined";
    }else if(e.type==="fulfill"){
      if(o.state!=="accepted")fail("Acceptance required");
      o.cost=cents(e.cost);o.state="fulfilled";
    }else if(e.type==="payment"){
      if(!["accepted","fulfilled"].includes(o.state)||cents(e.amount)===0||sum(o.paid,e.amount)>o.price)fail("Payment outside agreed terms");
      o.paid=sum(o.paid,e.amount);
    }else if(e.type==="soil"){
      if(o.state!=="fulfilled"||o.paid!==o.price||e.authorized!==true||cents(e.amount)===0||sum(o.soil,e.amount)>Math.max(0,o.paid-o.cost))fail("Unfunded or unauthorized reserve");
      o.soil=sum(o.soil,e.amount);soil=sum(soil,e.amount);
    }else if(e.type==="feedback"){
      if(o.state!=="fulfilled"||typeof e.opennessMattered!=="boolean"||o.feedback!==null)fail("Feedback not admissible");
      o.feedback=e.opennessMattered;
    }
  }
  const groups={control:{offers:0,accepted:0,declined:0,fulfilled:0,fullyPaidFulfilled:0,opennessFeedback:0,positiveFeedback:0},open:{offers:0,accepted:0,declined:0,fulfilled:0,fullyPaidFulfilled:0,opennessFeedback:0,positiveFeedback:0}};
  let acceptedValue=0, deliveredValue=0, cash=0, receivable=0, advance=0, directCosts=0;
  const prices=new Map();
  for(const o of orders.values()){
    const g=groups[o.variant];g.offers++;if(o.state==="declined")g.declined++;
    if(["accepted","fulfilled"].includes(o.state)){g.accepted++;acceptedValue=sum(acceptedValue,o.price);}
    cash=sum(cash,o.paid);
    if(o.state==="accepted")advance=sum(advance,o.paid);
    if(o.state==="fulfilled"){
      g.fulfilled++;if(o.paid===o.price)g.fullyPaidFulfilled++;
      deliveredValue=sum(deliveredValue,o.price);directCosts=sum(directCosts,o.cost);receivable=sum(receivable,o.price-o.paid);
      if(o.feedback!==null){g.opennessFeedback++;if(o.feedback)g.positiveFeedback++;}
    }
    if(!prices.has(o.recipe))prices.set(o.recipe,new Set());prices.get(o.recipe).add(o.price);
  }
  return {mode:"synthetic-only",currency:"USD",publicSeeds:[...recipes.values()],commons:{releasedRevisions:recipes.size,voluntaryActs:gifts.size},financial:{acceptedOrderValueCents:acceptedValue,deliveredValueCents:deliveredValue,cashRecordedCents:cash,unpaidDeliveredCents:receivable,unearnedAdvanceCents:advance,directCostsCents:directCosts,deliveredContributionCents:deliveredValue-directCosts,authorizedSoilReserveCents:soil},comparison:{groups,samePriceWithinRevision:[...prices.values()].every(p=>p.size===1),causalClaim:false},capital:{status:"HOLD",collateralValue:null,creditCreated:false,reason:"Synthetic records are not financial statements, verified receivables, legal authority or lender acceptance."}};
}

function fixture(){
  const out=[{event:"seed-1",type:"seed",recipe:"bookmark",revision:1,previous:null,category:"paper-craft",permission:"CC0",consent:true,review:"synthetic-cleared",method:"fold-paper-bookmark"}];
  for(let i=1;i<=10;i++){
    const order="order-"+i;const variant=i<=5?"control":"open";
    out.push({event:"offer-"+i,type:"offer",order,recipe:"bookmark@1",variant,price:1000});
    if([1,6,7,8].includes(i)){
      out.push({event:"accept-"+i,type:"accept",order});
      if(i===8){out.push({event:"payment-"+i,type:"payment",order,amount:300});continue;}
      out.push({event:"fulfill-"+i,type:"fulfill",order,cost:500});
      if(i!==7)out.push({event:"payment-"+i,type:"payment",order,amount:1000});
      if(i===6){out.push({event:"soil-6",type:"soil",order,amount:100,authorized:true},{event:"feedback-6",type:"feedback",order,opennessMattered:true});}
    }else out.push({event:"decline-"+i,type:"decline",order});
  }
  out.push({event:"gift-1",type:"gift",gift:"demonstration",description:"voluntary-demonstration"});return out;
}

function verify(){
  const e=fixture(),r=openRecipeLab(e),checks=[];
  const check=(n,b)=>{if(!b)throw Error("FAIL "+n);checks.push(n)};
  const rejects=(n,events)=>{let rejected=false;try{openRecipeLab(events)}catch{rejected=true}check(n,rejected)};
  const f=r.financial;
  check("10 offers / 4 accepted / 6 declined",r.comparison.groups.open.offers+r.comparison.groups.control.offers===10&&r.comparison.groups.open.accepted+r.comparison.groups.control.accepted===4&&r.comparison.groups.open.declined+r.comparison.groups.control.declined===6);
  check("4000 accepted / 3000 delivered",f.acceptedOrderValueCents===4000&&f.deliveredValueCents===3000);
  check("cash 2300 / receivable 1000 / advance 300",f.cashRecordedCents===2300&&f.unpaidDeliveredCents===1000&&f.unearnedAdvanceCents===300);
  check("costs 1500 / contribution 1500 / soil 100",f.directCostsCents===1500&&f.deliveredContributionCents===1500&&f.authorizedSoilReserveCents===100);
  check("gift is not sale",r.commons.voluntaryActs===1&&f.cashRecordedCents===2300);
  check("two paid fulfilled orders, threshold not met",r.comparison.groups.open.fullyPaidFulfilled+r.comparison.groups.control.fullyPaidFulfilled===2);
  check("no collateral or causal claim",r.capital.status==="HOLD"&&r.capital.collateralValue===null&&!r.comparison.causalClaim);
  check("same-price comparison",r.comparison.samePriceWithinRevision);
  check("deterministic replay",JSON.stringify(r)===JSON.stringify(openRecipeLab(e)));
  rejects("nutrition blocked",[{...e[0],category:"infant-nutrition"}]);
  rejects("no consent blocked",[{...e[0],consent:false}]);
  rejects("unreviewed blocked",[{...e[0],review:"pending"}]);
  rejects("private extra fields blocked",[{...e[0],privateNote:"not exported"}]);
  rejects("broken revision blocked",[{...e[0],revision:2,previous:"bookmark@1"}]);
  check("valid revision preserved",openRecipeLab([e[0],{...e[0],event:"seed-2",revision:2,previous:"bookmark@1"}]).publicSeeds.length===2);
  rejects("duplicate event blocked",[...e,e[0]]);
  rejects("payment on declined offer blocked",[...e,{event:"bad-pay",type:"payment",order:"order-2",amount:100}]);
  rejects("duplicate fulfillment blocked",[...e,{event:"bad-fulfill",type:"fulfill",order:"order-1",cost:1}]);
  rejects("overpayment blocked",[...e,{event:"bad-pay",type:"payment",order:"order-1",amount:1}]);
  rejects("unpaid soil blocked",[...e,{event:"bad-soil",type:"soil",order:"order-7",amount:1,authorized:true}]);
  rejects("excess soil blocked",[...e,{event:"bad-soil",type:"soil",order:"order-6",amount:401,authorized:true}]);
  rejects("unauthorized soil blocked",[...e,{event:"bad-soil",type:"soil",order:"order-6",amount:1,authorized:false}]);
  rejects("negative costs blocked",[e[0],{event:"offer-x",type:"offer",order:"order-x",recipe:"bookmark@1",variant:"open",price:-1}]);
  rejects("zero-price commercial offer blocked",[e[0],{event:"offer-x",type:"offer",order:"order-x",recipe:"bookmark@1",variant:"open",price:0}]);
  return {checks,receipt:r};
}

export { openRecipeLab, fixture, verify };
console.log(JSON.stringify(verify(), null, 2));
