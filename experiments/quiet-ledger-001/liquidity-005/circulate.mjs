// Synthetic-only circulating-layer experiment. No real money or payment instructions.
import {makeWorld,discover} from '../liquidity-003/cultivate.mjs';
function scenario(seed,shock){
 const modes=['normal','correlated','prolonged','merchant-refusal','redemption-outage','redemption-run','credit-default','failed-generation'];
 if(!modes.includes(shock))throw Error('INVALID_SHOCK');
 const parent=makeWorld(seed,shock==='normal'?'ordinary':shock==='prolonged'?'prolonged':shock==='failed-generation'?'bad-technology':'correlated');
 return {...parent,shock,schema:'jubilee.circulating.synthetic/v1',days:60,people:parent.people.map(p=>({...p,flows:p.flows.slice(0,60)}))};
}
function simulate(w,policy){
 const check=(x,m)=>{if(!x)throw Error(m)},valid=n=>Number.isSafeInteger(n)&&n>=0;
 check(w.schema==='jubilee.circulating.synthetic/v1'&&['A','B','C','D','E','F'].includes(policy),'SYNTHETIC_ONLY');
 check(Number.isInteger(w.days)&&w.days>=1&&w.days<=365&&w.people.length===8&&[w.pool,w.protectedPool].every(valid)&&w.pool>=w.protectedPool,'INVALID_WORLD');
 check(w.people.every(p=>valid(p.opening)&&valid(p.reserve)&&p.flows.length===w.days&&p.flows.every(f=>[f.income,f.need,f.hours,f.outsideRate].every(valid)))&&new Set(w.people.map(p=>p.id)).size===8,'INVALID_PEOPLE');
 const people=w.people.map(p=>({...p,cash:p.opening,token:0,queued:0,credit:0,arrears:0,unmet:0}));
 const get=id=>people.find(p=>p.id===id),usable=w.pool-w.protectedPool;
 const reserve=policy==='A'?{shared:usable,hearth:0,circulation:0,cultivation:0}:{shared:0,hearth:Math.floor(usable*.6),circulation:Math.floor(usable*.2),cultivation:usable-Math.floor(usable*.6)-Math.floor(usable*.2)};
 const opening={...reserve},initial=w.pool+people.reduce((s,p)=>s+p.cash,0);
 const backed=['D','F'].includes(policy),mutual=['E','F'].includes(policy),membrane=['C','D','E','F'].includes(policy);
 let backing=0,issued=0,redeemed=0,tokenVolume=0,cashVolume=0,creditVolume=0,peakSupply=0,peakDebt=0,peakQueue=0,externalIn=0,externalPaid=0,externalCost=0,loanIssued=0,loanReturned=0,gifts=0,unmet=0,householdUnmet=0,unmetDays=0,localVolume=0,localUnits=0,externalUnits=0,blockedRedemptions=0,membraneFlow=0,saved=0,projectCost=0,projectWages=0,projects=0,failed=0,foregone=0;
 const loans=[],journal=[],householdTrace=[],stock={...w.stock},held={};let job=null;
 const log=(day,type,data)=>journal.push({day,type,...data});
 const amount=(n)=>check(valid(n),'INVALID_AMOUNT');
 const accept=(seller,day,rail)=>seller.role==='business'&&seller.lendConsent&&!(w.shock==='merchant-refusal'&&day>=10&&day<40&&(seller.id+day)%3!==0)&&(rail!=='credit'||seller.id!==7);
 const cap=p=>p.role==='business'&&p.lendConsent?700:0;
 const creditFloor=(p,day)=>w.shock==='credit-default'&&day>=25&&p.id===5?Math.max(0,-p.credit):cap(p);
 function assertState(){
  const cash=people.reduce((s,p)=>s+p.cash,0),supply=people.reduce((s,p)=>s+p.token+p.queued,0);
  check(Object.values(reserve).every(valid)&&valid(backing)&&people.every(p=>valid(p.cash)&&valid(p.token)&&valid(p.queued)&&valid(p.arrears)&&Number.isSafeInteger(p.credit)&&p.credit<=1000&&p.credit>=-cap(p)),'BALANCE_BOUND');
  check(backing===supply&&issued-redeemed===supply,'BACKING_CONSERVATION');
  check(people.reduce((s,p)=>s+p.credit,0)===0,'MUTUAL_ZERO_SUM');
  check(initial+externalIn-externalPaid-externalCost===w.protectedPool+Object.values(reserve).reduce((a,b)=>a+b,0)+backing+cash,'CASH_CONSERVATION');
  check(loanIssued-loanReturned===loans.reduce((s,l)=>s+l.left,0),'PRINCIPAL_CONSERVATION');
  peakSupply=Math.max(peakSupply,supply);peakDebt=Math.max(peakDebt,people.reduce((s,p)=>s+Math.max(0,-p.credit),0));peakQueue=Math.max(peakQueue,people.reduce((s,p)=>s+p.queued,0));
 }
 function moveToHearth(n,day){
  if(!membrane||reserve.hearth>=n)return;
  // Only an explicitly flexible cultivation tranche (half the initial allocation)
  // may be reassigned, never a restricted or already committed asset.
  const limit=Math.max(0,Math.floor(opening.cultivation/2)-membraneFlow);
  const m=Math.min(n-reserve.hearth,reserve.cultivation,limit);
  if(m){reserve.cultivation-=m;reserve.hearth+=m;membraneFlow+=m;log(day,'CONSENTED_MEMBRANE',{cents:m})}
 }
 function aid(p,wanted,day,asToken){
  amount(wanted);if(!wanted)return 0;
  const household=p.role==='household',key=policy==='A'?'shared':household?'hearth':'circulation';
  if(!household&&(!p.lendConsent||loans.some(l=>l.to===p.id&&l.left>0)))return 0;
  if(household)moveToHearth(wanted,day);
  const n=Math.min(wanted,reserve[key],household?wanted:1000);
  if(!n)return 0;
  reserve[key]-=n;
  if(household)gifts+=n;else{loanIssued+=n;loans.push({to:p.id,key,left:n,due:day+7})}
  if(asToken){check(backed,'RAIL_NOT_ALLOWED');backing+=n;issued+=n;p.token+=n;log(day,'ISSUE',{to:p.id,source:key,cents:n})}else p.cash+=n;
  assertState();return n;
 }
 function trade(b,s,n,rail,day){
  amount(n);check(b.id!==s.id,'SELF_TRADE');if(!n)return 0;
  if(rail==='cash'){check(b.cash>=n,'CASH_OVERSPEND');b.cash-=n;s.cash+=n;cashVolume+=n}
  if(rail==='token'){check(backed&&accept(s,day,'token')&&b.token>=n,'TOKEN_REFUSED');b.token-=n;s.token+=n;tokenVolume+=n}
  if(rail==='credit'){check(mutual&&accept(s,day,'credit')&&b.lendConsent&&b.credit-n>=-creditFloor(b,day)&&s.credit+n<=1000&&!(w.shock==='credit-default'&&day>=25&&b.id===5&&b.credit-n<Math.min(0,b.credit)),'CREDIT_REFUSED');b.credit-=n;s.credit+=n;creditVolume+=n}
  localVolume+=n;localUnits+=n;assertState();return n;
 }
 for(let d=0;d<w.days;d++){
  const hours=new Map(people.map(p=>[p.id,p.flows[d].hours]));
  const outage=w.shock==='redemption-outage'&&d>=15&&d<35;
  for(const p of people){
   const f=p.flows[d];p.cash+=f.income;externalIn+=f.income;
   if(backed&&p.token>0&&(p.role==='business'||p.arrears>0)){
    const request=w.shock==='redemption-run'&&d>=18&&d<26?p.token:Math.min(p.token,Math.max(0,p.reserve+f.need-p.cash));
    p.token-=request;p.queued+=request;
   }
   if(p.queued){if(outage)blockedRedemptions+=p.queued;else{const n=p.queued;p.queued=0;backing-=n;redeemed+=n;p.cash+=n;log(d,'REDEEM',{owner:p.id,cents:n})}}
  }
  assertState();
  if(job&&job.end===d){const o=w.outcomes[job.id];job.active=!!o.success;job.expires=d+30;if(!job.active)failed++;log(d,'ASSAY',{id:job.id,success:job.active})}
  // Finite local offers, priced in cents with one unit of demand per cent.
  // This is a nominal capacity proxy, not physical inventory or market valuation.
  const available=new Map(people.filter(p=>p.role==='business').map(p=>[p.id,Math.min(420,140+70*hours.get(p.id))]));
  const supplyAtStart=[...available.values()].reduce((a,b)=>a+b,0),volumeAtStart=localUnits;
  const today={};
  for(const buyer of [...people].sort((a,b)=>Number(b.role==='household')-Number(a.role==='household')||((a.id+d)%8)-((b.id+d)%8))){
   const f=buyer.flows[d],cut=job?.active&&d<job.expires&&job.target===buyer.id?Math.min(f.need,w.outcomes[job.id].rate):0;
   saved+=cut;let need=f.need-cut;
   // At least half of each person's requirement is external cash-only.
   let local=Math.floor(need/2);
   for(const s of people.filter(p=>p.role==='business'&&p.id!==buyer.id).sort((a,b)=>((a.id+d)%8)-((b.id+d)%8))){
    let n=Math.min(local,available.get(s.id));if(!n)continue;
    let fill=0;
    if(backed&&accept(s,d,'token'))fill+=trade(buyer,s,Math.min(n,buyer.token),'token',d);
    if(fill<n)fill+=trade(buyer,s,Math.min(n-fill,buyer.cash),'cash',d);
    if(fill<n&&backed&&accept(s,d,'token')&&!outage){aid(buyer,n-fill,d,true);fill+=trade(buyer,s,Math.min(n-fill,buyer.token),'token',d)}
    if(fill<n&&mutual&&buyer.lendConsent&&accept(s,d,'credit')){
     let room=creditFloor(buyer,d)+buyer.credit;if(w.shock==='credit-default'&&d>=25&&buyer.id===5)room=Math.max(0,buyer.credit);
     const q=Math.min(n-fill,Math.max(0,room),1000-s.credit);if(q)fill+=trade(buyer,s,q,'credit',d);
    }
    if(fill<n){aid(buyer,n-fill,d,false);fill+=trade(buyer,s,Math.min(n-fill,buyer.cash),'cash',d)}
    available.set(s.id,available.get(s.id)-fill);local-=fill;need-=fill;if(!local)break;
   }
   // Unserved local demand can be purchased externally, but only for cash.
   if(buyer.cash<need)aid(buyer,need-buyer.cash,d,false);
   const pay=Math.min(need,buyer.cash);buyer.cash-=pay;externalPaid+=pay;externalUnits+=pay;need-=pay;
   buyer.arrears+=need;buyer.unmet+=need;unmet+=need;if(need)unmetDays++;if(buyer.role==='household'){householdUnmet+=need;today[buyer.id]=need}
   assertState();
  }
  check(localUnits-volumeAtStart<=supplyAtStart,'LOCAL_CAPACITY');
  householdTrace.push(today);
  for(const p of people){const catchup=Math.min(p.arrears,Math.max(0,p.cash-p.reserve));p.cash-=catchup;p.arrears-=catchup;externalPaid+=catchup;externalUnits+=catchup}
  for(const l of loans){if(!l.left||d<l.due)continue;const p=get(l.to);if(p.arrears||(w.shock==='credit-default'&&p.id===5&&d>=25))continue;const next=p.flows.slice(d+1,d+8).reduce((s,f)=>s+f.need,0),n=Math.min(l.left,Math.max(0,p.cash-p.reserve-next));p.cash-=n;reserve[l.key]+=n;l.left-=n;loanReturned+=n}
  // F uses actual parent recipe discovery. One bounded project, no token
  // issuance from forecast benefits, wages paid, materials consumed.
  if(policy==='F'&&!job&&d>=1&&d<20&&people.filter(p=>p.cash<p.reserve+p.flows.slice(d+1,d+8).reduce((s,f)=>s+f.need,0)).length>=4){
   const candidate=discover({...w,schema:'jubilee.cultivation.synthetic/v1'}).find(c=>c.recipe==='weatherize'&&c.target===0&&c.teams.some(t=>t.every(id=>hours.get(id)>=2)));
   if(candidate&&stock[candidate.material]>=candidate.quantity&&reserve.cultivation>=candidate.cost+280){
    const team=candidate.teams.find(t=>t.every(id=>hours.get(id)>=2));reserve.cultivation-=candidate.cost+280;externalCost+=candidate.cost;projectCost+=candidate.cost;projectWages+=280;stock[candidate.material]-=candidate.quantity;
    for(const id of team){hours.set(id,hours.get(id)-2);get(id).cash+=140;foregone+=2*get(id).flows[d].outsideRate}
    job={id:candidate.id,target:candidate.target,end:d+candidate.lead,active:false};projects++;log(d,'CULTIVATE',{id:job.id,cost:candidate.cost,wages:280});
   }
  }
  for(const p of people){const n=hours.get(p.id)*p.flows[d].outsideRate;p.cash+=n;externalIn+=n}
  assertState();
 }
 return {policy,seed:w.seed,shock:w.shock,unmet,householdUnmet,unmetDays,arrears:people.reduce((s,p)=>s+p.arrears,0),localVolume,cashVolume,tokenVolume,creditVolume,externalPaid,issued,redeemed,backing,peakSupply,peakQueue,blockedRedemptions,peakDebt,creditOutstanding:people.reduce((s,p)=>s+Math.max(0,-p.credit),0),defaultExposure:w.shock==='credit-default'?Math.max(0,-get(5).credit):0,loanOutstanding:loanIssued-loanReturned,gifts,membraneFlow,projects,failed,saved,projectCost,projectWages,foregone,reserve,householdTrace,journal,authority:'none',realSettlement:false};
}
function benchmark(count=48,start=40000){
 const shocks=['normal','correlated','prolonged','merchant-refusal','redemption-outage','redemption-run','credit-default','failed-generation'],policies=['A','B','C','D','E','F'],rows=[],comparisons=[];
 for(const shock of shocks)for(let seed=start;seed<start+count;seed++){
  const w=scenario(seed,shock),rs=policies.map(p=>simulate(w,p));
  for(const r of rs){const {journal,householdTrace,...x}=r;rows.push(x)}
  for(const r of rs.slice(1)){const base=rs[0],sums={};let harm=false;for(let d=0;d<base.householdTrace.length;d++)for(const id of Object.keys(base.householdTrace[d])){sums[id]=(sums[id]??0)+r.householdTrace[d][id]-base.householdTrace[d][id];if(sums[id]>0)harm=true}comparisons.push({seed,shock,policy:r.policy,harm,delta:r.unmet-base.unmet})}
 }
 const summary=policies.map(policy=>{const a=rows.filter(r=>r.policy===policy),c=comparisons.filter(r=>r.policy===policy),o={policy,runs:a.length,betterVsPool:c.filter(x=>x.delta<0).length,tiedVsPool:c.filter(x=>x.delta===0).length,worseVsPool:c.filter(x=>x.delta>0).length,householdHarmVsPool:c.filter(x=>x.harm).length};for(const k of ['unmet','householdUnmet','unmetDays','localVolume','cashVolume','tokenVolume','creditVolume','issued','redeemed','backing','peakSupply','peakQueue','blockedRedemptions','peakDebt','creditOutstanding','defaultExposure','loanOutstanding','membraneFlow','projects','failed','saved','projectCost','projectWages','foregone'])o[k]=a.reduce((s,r)=>s+r[k],0);return o});
 return {worlds:shocks.length*count,executions:rows.length,summary,rows,comparisons};
}
function verify(){
 let checks=0;const ok=(v,m)=>{if(!v)throw Error(m);checks++};
 const w=scenario(40000,'correlated'),a=simulate(w,'A'),f=simulate(w,'F');
 ok(JSON.stringify(f)===JSON.stringify(simulate(w,'F')),'deterministic');
 ok(a.tokenVolume===0&&a.creditVolume===0&&a.projects===0,'control rail isolation');
 ok(f.issued-f.redeemed===f.backing,'backing');ok(f.localVolume===f.cashVolume+f.tokenVolume+f.creditVolume,'volume separation');
 ok(f.authority==='none'&&!f.realSettlement,'no authority');
 ok(simulate(w,'B').membraneFlow===0,'restricted reserve');ok(f.membraneFlow<=Math.floor((w.pool-w.protectedPool)*.2/2),'membrane bounded');
 ok(simulate(w,'E').issued===0,'mutual not backed money');ok(simulate(w,'D').creditVolume===0,'backed not credit');
 const out=benchmark();ok(out.worlds===384&&out.executions===2304,'matched worlds');
 ok(out.rows.every(r=>r.backing===r.issued-r.redeemed),'all backing');
 ok(out.rows.every(r=>r.localVolume===r.cashVolume+r.tokenVolume+r.creditVolume),'all volumes');
 ok(out.rows.filter(r=>r.shock==='failed-generation').every(r=>r.saved===0),'failed projects no yield');
 ok(out.summary.find(r=>r.policy==='D').tokenVolume>0,'token lane exercised');
 ok(out.summary.find(r=>r.policy==='E').creditVolume>0,'credit lane exercised');
 ok(out.rows.some(r=>r.shock==='redemption-outage'&&r.blockedRedemptions>0),'outage queue exercised');
 ok(out.summary.find(r=>r.policy==='F').projects>0,'generation exercised');
 ok(out.rows.every(r=>r.defaultExposure<=r.creditOutstanding),'default exposure remains liability');
 return {checks,...out};
}
export {scenario,simulate,benchmark,verify};
