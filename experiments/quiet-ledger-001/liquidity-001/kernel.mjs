// Synthetic-only temporal kernel. Day-end forecasts; no custody or payment authority.
function forecast({opening,flows,reserve=0},days,adjustments=[]){
 const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 if(!int(days,1,1825)||!int(opening,0,1e9)||!int(reserve,0,1e9)||!Array.isArray(flows)||!Array.isArray(adjustments)||flows.length+adjustments.length>10000)throw Error('INVALID_FORECAST');
 const net=Array(days+1).fill(0),seen=new Set();
 for(const f of [...flows,...adjustments]){
  if(!f||Object.keys(f).sort().join(',')!=='cents,day,id'||typeof f.id!=='string'||!f.id||seen.has(f.id)||!int(f.day,0,days)||!int(f.cents,-1e9,1e9))throw Error('INVALID_FLOW');
  seen.add(f.id);net[f.day]+=f.cents;
 }
 let balance=opening;
 const rows=net.map((cents,day)=>{balance+=cents;return {day,net:cents,balance,gap:Math.max(0,reserve-balance)}});
 const horizons=[1,7,30,90,365,730,1825].filter(d=>d<=days).map(d=>{const r=rows.slice(0,d+1);return {days:d,minimumBalance:Math.min(...r.map(x=>x.balance)),maximumGap:Math.max(...r.map(x=>x.gap)),shortfallDays:r.filter(x=>x.gap>0).length}});
 return {rows,horizons,maximumGap:Math.max(...rows.map(x=>x.gap)),shortfallDays:rows.filter(x=>x.gap>0).length,finalBalance:balance};
}
function plan(input){
 const require=(v,m)=>{if(!v)throw Error(m)};
 const {days,start,due,borrower,lenders,scenarios}=input;
 require(input.mode==='synthetic-only'&&input.currency==='USD-cent','SYNTHETIC_CENTS_ONLY');
 require(Number.isInteger(days)&&days>=1&&days<=1825&&Number.isInteger(start)&&Number.isInteger(due)&&start>=0&&start<due&&due<=days,'INVALID_INTERVAL');
 require(Array.isArray(scenarios)&&scenarios.length>0&&scenarios.length<=32&&Array.isArray(lenders)&&lenders.length<=100,'INVALID_PARTICIPANTS');
 require(borrower&&typeof borrower.id==='string'&&borrower.id&&Number.isSafeInteger(borrower.maxPrincipal)&&borrower.maxPrincipal>=0&&borrower.maxPrincipal<=1e9,'INVALID_BORROWER');
 const ids=new Set([borrower.id]),names=new Set();
 for(const l of lenders){require(l&&typeof l.id==='string'&&l.id&&!ids.has(l.id)&&Number.isSafeInteger(l.maxExposure)&&l.maxExposure>=0&&l.maxExposure<=1e9&&Number.isInteger(l.latestDue)&&l.latestDue>=0&&l.latestDue<=days,'INVALID_LENDER');ids.add(l.id)}
 const base=scenarios.map(s=>{
  require(s&&typeof s.id==='string'&&s.id&&!names.has(s.id)&& (s.repaymentDay===null||Number.isInteger(s.repaymentDay)&&s.repaymentDay>=due&&s.repaymentDay<=days)&&s.borrower&&s.lenders&&Object.keys(s.lenders).length===lenders.length,'INVALID_SCENARIO');names.add(s.id);
  return {scenario:s,borrower:forecast(s.borrower,days),lenders:lenders.map(l=>{require(Object.hasOwn(s.lenders,l.id),'MISSING_LENDER_FORECAST');return forecast(s.lenders[l.id],days)})};
 });
 require(base.some(x=>x.scenario.repaymentDay===due),'MISSING_ON_TIME_SCENARIO');
 require(base.some(x=>x.scenario.repaymentDay===null),'MISSING_NO_REPAYMENT_STRESS');
 let minimum=0;const reasons=new Set();
 for(const b of base){
  for(const r of b.borrower.rows){
   const inBridge=r.day>=start&&(b.scenario.repaymentDay===null||r.day<b.scenario.repaymentDay);
   if(inBridge)minimum=Math.max(minimum,r.gap);
   else if(r.gap>0)reasons.add('GAP_OUTSIDE_BRIDGE_WINDOW');
  }
 }
 if(minimum>borrower.maxPrincipal)reasons.add('BORROWER_LIMIT');
 if(borrower.consent!==true&&minimum>0)reasons.add('BORROWER_CONSENT_REQUIRED');
 const capacity=lenders.map((l,i)=>{
  // Do not rely on any future repayment to protect lender liquidity.
  const headroom=Math.min(...base.map(b=>Math.min(...b.lenders[i].rows.filter(r=>r.day>=start).map(r=>r.balance-(b.scenario.lenders[l.id].reserve??0)))));
  const baselineGap=base.some(b=>b.lenders[i].maximumGap>0);
  return {id:l.id,cents:l.consent===true&&l.latestDue>=due&&!baselineGap?Math.max(0,Math.min(headroom,l.maxExposure)):0};
 });
 let left=minimum;const allocations=[];
 for(const c of capacity){const cents=Math.min(left,c.cents);if(cents>0)allocations.push({lender:c.id,cents});left-=cents}
 if(left>0)reasons.add('INSUFFICIENT_SAFE_LIQUIDITY');
 const candidate=reasons.size===0;
 const actual=candidate?allocations:[];
 const total=actual.reduce((a,x)=>a+x.cents,0);
 const results=base.map(b=>{
  const s=b.scenario, repayment=s.repaymentDay;
  const changes=total?[{id:'@bridge-in',day:start,cents:total},...(repayment===null?[]:[{id:'@bridge-out',day:repayment,cents:-total}])]:[];
  const after=forecast(s.borrower,days,changes);
  const lenderResults=lenders.map((l,i)=>{
   const n=actual.find(a=>a.lender===l.id)?.cents??0;
   const delta=n?[{id:'@advance-out',day:start,cents:-n},...(repayment===null?[]:[{id:'@principal-return',day:repayment,cents:n}])]:[];
   const result=forecast(s.lenders[l.id],days,delta);
   return {id:l.id,baselineGap:b.lenders[i].maximumGap,afterGap:result.maximumGap,finalBalance:result.finalBalance};
  });
  return {id:s.id,repaymentDay:repayment,baselineGap:b.borrower.maximumGap,afterGap:after.maximumGap,baselineShortfallDays:b.borrower.shortfallDays,afterShortfallDays:after.shortfallDays,horizons:after.horizons,outstandingPrincipal:repayment===null?total:0,contractualDueDay:due,lateOrMissingRepayment:total>0&&(repayment===null||repayment>due),lenderResults};
 });
 return {status:!candidate?'HOLD':minimum===0?'NO_BRIDGE_NEEDED':'CANDIDATE_REVIEW',minimumCents:minimum,unallocatedCents:left,reasons:[...reasons],allocations:actual,results,interestCents:0,authority:'none',realSettlement:false,publicProjection:{mode:'synthetic-only',individualAmounts:false,recipientRecords:false}};
}
function checks(){
 const assert=(x,m)=>{if(!x)throw Error(m)},eq=(a,b,m)=>assert(JSON.stringify(a)===JSON.stringify(b),m),reject=(fn,m)=>{let b=false;try{fn()}catch{b=true}assert(b,m)};
 const f=(opening,reserve,flows=[])=>({opening,reserve,flows});
 const s=(id,repaymentDay,revenueDay)=>({id,repaymentDay,borrower:f(10000,0,[{id:'bill',day:2,cents:-60000},{id:'income',day:revenueDay,cents:80000}]),lenders:{a:f(70000,40000),b:f(50000,30000)}});
 const fixture={mode:'synthetic-only',currency:'USD-cent',days:30,start:1,due:7,borrower:{id:'shop',consent:true,maxPrincipal:50000},lenders:[{id:'a',consent:true,maxExposure:30000,latestDue:7},{id:'b',consent:true,maxExposure:20000,latestDue:7}],scenarios:[s('on-time',7,6),s('late',10,9),s('no-return',null,9)]};
 const r=plan(fixture);
 eq(r.status,'CANDIDATE_REVIEW','candidate');eq(r.minimumCents,50000,'minimal fixed bridge');eq(r.allocations,[{lender:'a',cents:30000},{lender:'b',cents:20000}],'distributed cap');assert(r.results.every(x=>x.afterGap===0&&x.lenderResults.every(l=>l.afterGap===0)),'all modeled gaps closed');eq(r.results.map(x=>x.outstandingPrincipal),[0,0,50000],'default risk retained');eq(r.results[2].lenderResults.map(x=>x.finalBalance),[40000,30000],'buffers survive no repayment');eq(r.interestCents,0,'no interest');eq(r.authority,'none','no authority');eq(r.realSettlement,false,'no settlement');
 const smaller=forecast(fixture.scenarios[0].borrower,30,[{id:'in',day:1,cents:49999},{id:'out',day:7,cents:-49999}]);eq(smaller.maximumGap,1,'one cent less fails');
 const changed=fn=>{const a=JSON.parse(JSON.stringify(fixture));fn(a);return plan(a)};
 eq(changed(a=>a.lenders[1].consent=false).status,'HOLD','lender refusal');eq(changed(a=>a.lenders[0].latestDue=6).status,'HOLD','maturity mismatch');eq(changed(a=>a.borrower.maxPrincipal=49999).status,'HOLD','borrower limit');eq(changed(a=>a.borrower.consent=false).status,'HOLD','borrower consent');
 eq(changed(a=>a.scenarios[0].borrower.flows[1].day=8).status,'HOLD','repayment creates gap');eq(changed(a=>a.start=3).status,'HOLD','too late');eq(changed(a=>a.scenarios[2].lenders.a.flows.push({id:'rent',day:20,cents:-1})).status,'HOLD','future lender gap');eq(changed(a=>a.scenarios[1].lenders.a.flows.push({id:'rent',day:20,cents:-1000})).allocations,[],'no partial allocation');
 reject(()=>changed(a=>a.scenarios.pop()),'require default');reject(()=>changed(a=>a.currency='BTC'),'unit isolation');reject(()=>changed(a=>a.lenders[1].id='a'),'duplicate lender');reject(()=>forecast(f(10,0,[{id:'x',day:0,cents:1},{id:'x',day:1,cents:1}]),7),'duplicate event');reject(()=>forecast(f(10,0,[{id:'x',day:8,cents:1}]),7),'outside horizon');reject(()=>forecast(f(10,0,[{id:'x',day:1,cents:.5}]),7),'fractional cents');eq(forecast(f(0,0),1825).horizons.map(x=>x.days),[1,7,30,90,365,730,1825],'multi-year horizons');
 return {assertions:25,fixture: r};
}
console.log(JSON.stringify(checks(),null,2));
export {forecast,plan,checks};
