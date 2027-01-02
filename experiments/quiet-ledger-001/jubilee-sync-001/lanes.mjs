// Synthetic fixture only; no provider verification, authentication, persistence, real funds or encryption.
function runScenario(events){
 const fail=m=>{throw Error(m)}, check=(v,m)=>{if(!v)fail(m)};
 const exact=(e,keys)=>check(e&&Object.keys(e).sort().join(',')===keys.sort().join(','),'unexpected fields');
 const amount=n=>check(Number.isSafeInteger(n)&&n>0&&n<=1000000,'invalid cents');
 const ids=new Set(), transfers=new Set(), gifts=new Map(), loans=new Map(), gratitude=new Map(), lenders=new Map();
 let giftReserve=0;
 const fields={giftFund:['ref','cents'],gift:['recipient','cents','consented'],lender:['lender','available','buffer'],advance:['loan','recipient','lender','cents','dueDay','lenderConsent','borrowerConsent'],repay:['loan','ref','cents'],reverseRepay:['loan','ref'],gratitude:['act','recipient','reference','voluntary'],review:['loan','day']};
 const get=(map,k)=>{check(map.has(k),'unknown reference');return map.get(k)};
 const ref=x=>check(typeof x==='string'&&/^[a-z][a-z0-9-]{0,63}$/.test(x),'invalid synthetic id');
 for(const e of events){
  check(e&&Object.hasOwn(fields,e.type),'unknown event'); exact(e,['id','type',...fields[e.type]]); ref(e.id);check(!ids.has(e.id),'duplicate event');ids.add(e.id);
  switch(e.type){
   case 'giftFund':ref(e.ref);amount(e.cents);check(!transfers.has(e.ref),'duplicate external observation');transfers.add(e.ref);giftReserve+=e.cents;break;
   case 'gift':ref(e.recipient);amount(e.cents);check(e.consented===true&&giftReserve>=e.cents,'no consent or funding');giftReserve-=e.cents;gifts.set(e.id,{recipient:e.recipient,cents:e.cents});break;
   case 'lender':ref(e.lender);amount(e.available);check(Number.isSafeInteger(e.buffer)&&e.buffer>=0&&e.buffer<=e.available&&!lenders.has(e.lender),'invalid reserve');lenders.set(e.lender,{liquid:e.available,buffer:e.buffer});break;
   case 'advance':{ref(e.loan);ref(e.recipient);ref(e.lender);amount(e.cents);check(e.lender!==e.recipient&&!loans.has(e.loan)&&e.lenderConsent===true&&e.borrowerConsent===true&&Number.isSafeInteger(e.dueDay)&&e.dueDay>0,'invalid loan');const l=get(lenders,e.lender);check(l.liquid-l.buffer>=e.cents,'liquidity buffer');l.liquid-=e.cents;loans.set(e.loan,{recipient:e.recipient,lender:e.lender,principal:e.cents,outstanding:e.cents,dueDay:e.dueDay,repayments:new Map(),review:false});break;}
   case 'repay':{const l=get(loans,e.loan);ref(e.ref);amount(e.cents);check(!transfers.has(e.ref)&&e.cents<=l.outstanding,'duplicate or excess repayment');transfers.add(e.ref);l.outstanding-=e.cents;get(lenders,l.lender).liquid+=e.cents;l.repayments.set(e.ref,{cents:e.cents,reversed:false});break;}
   case 'reverseRepay':{const l=get(loans,e.loan),r=get(l.repayments,e.ref);check(!r.reversed,'duplicate reversal');r.reversed=true;l.outstanding+=r.cents;get(lenders,l.lender).liquid-=r.cents;l.review=true;break;}
   case 'gratitude':{ref(e.act);ref(e.recipient);check(e.voluntary===true&&!gratitude.has(e.act),'gratitude must be voluntary and unique');const x=gifts.get(e.reference)??loans.get(e.reference);check(x&&x.recipient===e.recipient,'recipient attribution required');gratitude.set(e.act,{kind:'WITNESS',nontransferable:true,financialEntitlement:false,reference:e.reference});break;}
   case 'review':{const l=get(loans,e.loan);check(Number.isSafeInteger(e.day)&&e.day>l.dueDay&&l.outstanding>0,'not overdue');l.review=true;break;}
  }
 }
 return {giftReserve,gifts:[...gifts],loans:[...loans].map(([id,l])=>[id,{...l,repayments:[...l.repayments]}]),lenders:[...lenders],gratitude:[...gratitude],publicProjection:{mode:'synthetic-only',lanes:['quiet-hearth','living-orchard'],recipientRecords:false,individualAmounts:false,gratitudeRecords:false},authority:'none',realSettlement:false};
}
function tests(){
 const ok=(v,m)=>{if(!v)throw Error(m)}, reject=(f,m)=>{let rejected=false;try{f()}catch{rejected=true}ok(rejected,m)};
 const events=[{id:'fund',type:'giftFund',ref:'fund-ref',cents:7800},{id:'gift',type:'gift',recipient:'household',cents:7800,consented:true},{id:'lender-a',type:'lender',lender:'business-a',available:50000,buffer:40000},{id:'lender-b',type:'lender',lender:'business-b',available:40000,buffer:20000},{id:'advance-a',type:'advance',loan:'loan-a',recipient:'shop',lender:'business-a',cents:10000,dueDay:7,lenderConsent:true,borrowerConsent:true},{id:'advance-b',type:'advance',loan:'loan-b',recipient:'shop',lender:'business-b',cents:20000,dueDay:14,lenderConsent:true,borrowerConsent:true}];
 const base=runScenario(events);ok(base.giftReserve===0,'gift fund conservation');ok(base.loans.reduce((s,[,l])=>s+l.outstanding,0)===30000,'principal only');ok(base.lenders[0][1].liquid===40000&&base.lenders[1][1].liquid===20000,'buffers preserved');
 const thanks={id:'thanks',type:'gratitude',act:'act-a',recipient:'shop',reference:'loan-a',voluntary:true};
 const t=runScenario([...events,thanks]);ok(JSON.stringify(t.loans)===JSON.stringify(base.loans)&&JSON.stringify(t.lenders)===JSON.stringify(base.lenders),'gratitude no financial effect');ok(t.gratitude[0][1].financialEntitlement===false,'no financial entitlement');
 const repayment={id:'pay',type:'repay',loan:'loan-a',ref:'pay-ref',cents:10000};const paid=runScenario([...events,repayment]);ok(paid.loans[0][1].outstanding===0&&paid.gratitude.length===0,'repay without thanks');ok(paid.lenders[0][1].liquid===50000,'principal returned');
 const reversed=runScenario([...events,repayment,{id:'reverse',type:'reverseRepay',loan:'loan-a',ref:'pay-ref'}]);ok(reversed.loans[0][1].outstanding===10000&&reversed.loans[0][1].review,'reversal restores principal and review');
 const late=runScenario([...events,{id:'late',type:'review',loan:'loan-a',day:8}]);ok(late.loans[0][1].outstanding===10000&&late.loans[0][1].review,'no late fee');
 reject(()=>runScenario([...events,{...events[4],id:'extra',loan:'extra-loan',cents:1}]),'overbooking');reject(()=>runScenario([...events,{...thanks,voluntary:false}]),'mandatory thanks');reject(()=>runScenario([...events,{...thanks,recipient:'stranger'}]),'foreign gratitude');reject(()=>runScenario([...events,thanks,{...thanks,id:'thanks-two'}]),'duplicate gratitude');reject(()=>runScenario([...events,{...repayment,cents:10001}]),'overpayment');reject(()=>runScenario([...events,repayment,{...repayment,id:'again',loan:'loan-b'}]),'reused payment observation');reject(()=>runScenario([...events,{id:'extra',type:'gift',recipient:'other',cents:1,consented:true}]),'unfunded gift');reject(()=>runScenario([...events,{...events[4],id:'extra',loan:'extra',interest:1}]),'hidden interest');reject(()=>runScenario([...events,{id:'convert',type:'issue-share'}]),'share conversion');ok(!JSON.stringify(t.publicProjection).includes('shop')&&!JSON.stringify(t.publicProjection).includes('10000'),'no individual public projection');ok(t.authority==='none'&&t.realSettlement===false,'synthetic only');
 return '20 assertions passed (synthetic fixture; not production)';
}
console.log(tests());
export {runScenario,tests};
