// Native parent discovery and portfolio gate; synthetic-only economic research.
import {makeWorld,discover} from '../liquidity-003/cultivate.mjs';
import {selectPortfolio} from '../liquidity-003/portfolio.mjs';
function scenario(seed,regime){
 const w=makeWorld(seed,regime);
 return {...w,people:w.people.map(p=>({...p,harvestConsent:p.role==='business'&&p.id%2===0}))};
}
function run(w,policy,shares=[60,20,20]){
 const ok=(v,m)=>{if(!v)throw Error(m)},int=n=>Number.isSafeInteger(n)&&n>=0;
 ok(w.schema==='jubilee.cultivation.synthetic/v1'&&['POOL','SPLIT','CULTIVATE','HARVEST'].includes(policy),'SYNTHETIC_ONLY');
 ok(shares.length===3&&shares.every(int)&&shares.reduce((a,b)=>a+b,0)===100,'INVALID_SPLIT');
 ok(int(w.pool)&&int(w.protectedPool)&&w.pool>=w.protectedPool&&int(w.market)&&w.days>=1&&w.days<=365&&w.people.length<=32,'INVALID_WORLD');
 ok(w.people.every(p=>p.role!=='household'||(!p.workConsent&&!p.lendConsent&&p.flows.every(f=>f.hours===0))),'HOUSEHOLD_ISOLATION_ASSUMPTION');
 const usable=w.pool-w.protectedPool, h=Math.floor(usable*shares[0]/100), c=Math.floor(usable*shares[1]/100);
 const reserve=policy==='POOL'?{hearth:0,circulation:0,cultivation:0,shared:usable}:{hearth:h,circulation:c,cultivation:usable-h-c,shared:0};
 const opening={...reserve},p=w.people.map(n=>({...n,cash:n.opening,arrears:0})),stock={...w.stock},book=new Map(),jobs=new Map(),loans=[],journal=[];
 const candidates=discover(w),get=id=>p.find(x=>x.id===id),initial=w.pool+p.reduce((s,n)=>s+n.cash,0);
 let externalIn=0,paid=0,externalCost=0,wages=0,foregone=0,earned=0,saved=0,gifts=0,issued=0,returned=0,harvest=0,pilots=0,rollouts=0,failed=0,negative=0,gateCalls=0,gateHolds=0,escrow=0,market=w.market,unmet=0,unmetDays=0,householdUnmet=0;
 const used=Object.fromEntries(Object.keys(stock).map(k=>[k,0])),held={...used},householdTrace=[],horizons=[];
 const log=(day,type,fields)=>journal.push({day,type,...fields});
 const slot=(id,day)=>'worker-'+id+'-'+day;
 const booked=(id,day)=>book.get(slot(id,day))??0;
 const addBook=(id,day,n)=>{const k=slot(id,day),v=booked(id,day)+n;ok(v>=0&&v<=get(id).flows[day].hours,'LABOR_OVERBOOK');book.set(k,v)};
 const release=(j,day)=>{
  const n=j.remainingCash;escrow-=n;reserve.cultivation+=n;j.remainingCash=0;
  stock[j.c.material]+=j.remainingMaterial;held[j.c.material]-=j.remainingMaterial;j.remainingMaterial=0;
  for(const id of j.team)addBook(id,j.rollDay,-2);
  log(day,'RESERVATION_RELEASED',{id:j.c.id,cents:n});
 };
 const perform=(j,stage,day,hours)=>{
  const pilot=stage==='pilot',n=pilot?1:2,cost=pilot?j.c.pilotCost:j.c.cost,qty=pilot?j.c.pilotQuantity:j.c.quantity,wage=j.team.length*n*70;
  ok(j.remainingCash>=cost+wage&&j.remainingMaterial>=qty,'RESERVATION_REQUIRED');
  j.remainingCash-=cost+wage;escrow-=cost+wage;externalCost+=cost;wages+=wage;
  j.remainingMaterial-=qty;held[j.c.material]-=qty;used[j.c.material]+=qty;
  for(const id of j.team){ok(hours.get(id)>=n&&get(id).workConsent,'WORK_CONSENT_OR_CAPACITY');hours.set(id,hours.get(id)-n);get(id).cash+=n*70;foregone+=n*get(id).flows[day].outsideRate;if(!pilot)addBook(id,day,-2)}
  j.state=pilot?'pilot-running':'rollout-running';j.end=day+(pilot?j.c.pilotLead:j.c.lead);
  if(pilot)pilots++;else rollouts++;
  log(day,'PROJECT_STAGE',{id:j.c.id,stage,cost,wage,quantity:qty});
 };
 for(let day=0;day<w.days;day++){
  const hours=new Map(p.map(x=>[x.id,x.flows[day].hours])),projectIncome=new Map(p.map(x=>[x.id,0]));
  for(const j of jobs.values()){
   if(j.state==='pilot-running'&&j.end===day){const o=w.outcomes[j.c.id];ok(o&&typeof o.signal==='boolean','MISSING_SIGNAL');if(o.signal){j.state='scheduled'}else{j.state='negative';negative++;release(j,day)}log(day,'PILOT_OBSERVED',{id:j.c.id,positive:o.signal})}
   if(j.state==='rollout-running'&&j.end===day){const o=w.outcomes[j.c.id];ok(o&&typeof o.success==='boolean'&&int(o.rate),'MISSING_OUTCOME');j.state=o.success?'active':'failed';j.expiry=day+30;if(!o.success)failed++;log(day,'ROLLOUT_OBSERVED',{id:j.c.id,success:o.success})}
   if(j.state==='active'&&j.expiry===day)j.state='expired';
  }
  for(const j of jobs.values())if(j.state==='scheduled'&&j.rollDay===day)perform(j,'rollout',day,hours);
  const needs=new Map();
  for(const n of p){const f=n.flows[day];n.cash+=f.income;externalIn+=f.income;const cut=Math.min(f.need,[...jobs.values()].filter(j=>j.state==='active'&&j.c.kind==='save'&&j.c.target===n.id).reduce((s,j)=>s+w.outcomes[j.c.id].rate,0));saved+=cut;needs.set(n.id,f.need-cut)}
  for(const j of jobs.values())if(j.state==='active'&&j.c.kind==='earn'&&market>0){
   const n=get(j.c.target);if(!n.workConsent||hours.get(n.id)<1)continue;
   hours.set(n.id,hours.get(n.id)-1);foregone+=n.flows[day].outsideRate;
   const amount=Math.min(market,w.outcomes[j.c.id].rate);market-=amount;n.cash+=amount;externalIn+=amount;earned+=amount;projectIncome.set(n.id,projectIncome.get(n.id)+amount);
  }
  for(const n of p){const amount=Math.min(n.cash,needs.get(n.id));n.cash-=amount;paid+=amount;needs.set(n.id,needs.get(n.id)-amount)}
  const ahead=n=>n.flows.slice(day+1,day+8).reduce((s,f)=>s+f.need,0);
  const pressure=p.filter(n=>n.cash<n.reserve+ahead(n)).length;
  // Rotation depends on day and identity, never on an investment outcome.
  const order=[...p].sort((a,b)=>Number(b.role==='household')-Number(a.role==='household')||((a.id+day)%p.length)-((b.id+day)%p.length));
  for(const n of order.filter(n=>n.role==='household')){
   const key=policy==='POOL'?'shared':'hearth',amount=Math.min(needs.get(n.id),reserve[key]);reserve[key]-=amount;needs.set(n.id,needs.get(n.id)-amount);paid+=amount;gifts+=amount;
  }
  for(const n of order.filter(n=>n.role==='business'&&n.lendConsent)){
   if(loans.some(l=>l.to===n.id&&l.left>0))continue;
   const key=policy==='POOL'?'shared':'circulation',amount=Math.min(needs.get(n.id),reserve[key],1000);
   if(amount){reserve[key]-=amount;paid+=amount;issued+=amount;needs.set(n.id,needs.get(n.id)-amount);loans.push({to:n.id,left:amount,due:day+7,key});log(day,'ADVANCE',{to:n.id,cents:amount})}
  }
  const household={};
  for(const n of p){const amount=needs.get(n.id);n.arrears+=amount;unmet+=amount;if(amount)unmetDays++;if(n.role==='household'){household[n.id]=amount;householdUnmet+=amount}const catchup=Math.min(n.arrears,Math.max(0,n.cash-n.reserve));n.cash-=catchup;n.arrears-=catchup;paid+=catchup}
  householdTrace.push(household);
  for(const l of loans){if(!l.left||day<l.due)continue;const n=get(l.to);if(n.arrears)continue;const amount=Math.min(l.left,Math.max(0,n.cash-n.reserve-ahead(n)));n.cash-=amount;reserve[l.key]+=amount;l.left-=amount;returned+=amount}
  if(policy==='HARVEST')for(const n of p){
   if(n.role!=='business'||!n.harvestConsent||n.arrears||needs.get(n.id)>0)continue;
   const amount=Math.min(Math.floor(projectIncome.get(n.id)/5),Math.max(0,n.cash-n.reserve-ahead(n)));
   n.cash-=amount;reserve.hearth+=amount;harvest+=amount;if(amount)log(day,'VOLUNTARY_HARVEST',{from:n.id,cents:amount});
  }
  // Cultivation uses only its own uncommitted reserve. No need to expose
  // household quantities to project selectors. No assumption of future receipts.
  if(['CULTIVATE','HARVEST'].includes(policy)&&day>=1&&pressure>=Math.ceil(p.length/2)&&reserve.cultivation>0&&day+7<w.days){
   const occupied=new Set([...jobs.values()].filter(j=>!['negative','failed','expired'].includes(j.state)).map(j=>j.c.target));
   const opts=[];
   const resources={...stock};
   for(const n of p){resources['target-'+n.id]=occupied.has(n.id)?0:1;resources[slot(n.id,day)]=hours.get(n.id)}
   for(const c of candidates){
    if(jobs.has(c.id)||occupied.has(c.target)||(c.kind==='earn'&&(!get(c.target).workConsent||market===0)))continue;
    const rollDay=day+c.pilotLead;if(rollDay+c.lead>=w.days)continue;
    for(const n of p)resources[slot(n.id,rollDay)]=n.flows[rollDay].hours-booked(n.id,rollDay);
    const team=c.teams.find(team=>team.every(id=>get(id).workConsent&&resources[slot(id,rollDay)]>=2));
    if(!team)continue;
    const directResources={[c.material]:c.quantity,['target-'+c.target]:1},pilotResources={[c.material]:c.pilotQuantity};
    for(const id of team){directResources[slot(id,rollDay)]=2;pilotResources[slot(id,day)]=1}
    const duration=Math.min(30,w.days-rollDay-c.lead);
    const benefit=c.kind==='earn'?Math.min(market,c.rate*duration):c.rate*duration;
    // Same published assumptions for all regimes, no hidden outcome access.
    const operatingOpportunity=c.kind==='earn'?Math.ceil(duration*32):0;
    const outsideOpportunity=team.reduce((s,id)=>s+2*get(id).flows[rollDay].outsideRate,0);
    const net=Math.max(0,benefit-operatingOpportunity-outsideOpportunity);
    opts.push({c,team,rollDay,rank:net-(c.cost+280),gate:{id:c.id,consent:true,successBps:6500,sensitivityBps:8000,specificityBps:8000,directBenefit:net,delayedBenefit:Math.max(0,net-c.rate),directCost:c.cost+280,pilotCost:c.pilotCost+140,directResources,pilotResources,householdDisplacement:0}});
   }
   opts.sort((a,b)=>b.rank-a.rank||a.c.id.localeCompare(b.c.id));const shortlist=opts.slice(0,6);
   if(shortlist.length){
    gateCalls++;const verdict=selectPortfolio({mode:'synthetic-only',cash:reserve.cultivation,protectedReserve:0,essentialCommitments:0,downsideBudget:reserve.cultivation,resources,projects:shortlist.map(o=>o.gate)});
    if(verdict.status==='HOLD')gateHolds++;
    for(const selected of verdict.selection){
     const o=shortlist.find(o=>o.c.id===selected.id),pilot=selected.mode==='PILOT',qty=o.c.quantity+(pilot?o.c.pilotQuantity:0),cost=selected.worstCaseCash;
     ok(reserve.cultivation>=cost&&stock[o.c.material]>=qty,'GATE_BUDGET_BREACH');
     reserve.cultivation-=cost;escrow+=cost;stock[o.c.material]-=qty;held[o.c.material]+=qty;
     for(const id of o.team)addBook(id,o.rollDay,2);
     const j={c:o.c,team:o.team,rollDay:o.rollDay,remainingCash:cost,remainingMaterial:qty,state:'scheduled'};
     jobs.set(o.c.id,j);log(day,'PORTFOLIO_RESERVED',{id:o.c.id,mode:selected.mode,cents:cost});
     if(pilot)perform(j,'pilot',day,hours);
    }
   }
  }
  for(const n of p){const amount=hours.get(n.id)*n.flows[day].outsideRate;n.cash+=amount;externalIn+=amount}
  const reserveCash=Object.values(reserve).reduce((a,b)=>a+b,0);
  ok(Object.values(reserve).every(int)&&int(escrow)&&market>=0&&p.every(n=>n.cash>=0&&n.arrears>=0),'NEGATIVE_RESOURCE');
  ok(initial+externalIn-paid-externalCost===w.protectedPool+reserveCash+escrow+p.reduce((s,n)=>s+n.cash,0),'CASH_CONSERVATION');
  ok(issued-returned===loans.reduce((s,l)=>s+l.left,0),'PRINCIPAL_CONSERVATION');
  ok(earned+market===w.market,'MARKET_CONSERVATION');
  ok(Object.keys(stock).every(k=>stock[k]>=0&&held[k]>=0&&stock[k]+held[k]+used[k]===w.stock[k]),'MATERIAL_CONSERVATION');
  ok(escrow===[...jobs.values()].reduce((s,j)=>s+j.remainingCash,0),'ESCROW_CONSERVATION');
  if(policy!=='POOL')ok(reserve.hearth===opening.hearth+harvest-gifts&&reserve.circulation===opening.circulation+returned-issued&&reserve.cultivation+escrow===opening.cultivation-externalCost-wages,'RING_FENCE_BREACH');
  if([6,29,59,89].includes(day)||day===w.days-1)horizons.push({day:day+1,unmet,householdUnmet,outstanding:issued-returned});
 }
 return {policy,seed:w.seed,regime:w.regime,shares,opening,reserve,escrow,unmet,unmetDays,householdUnmet,finalArrears:p.reduce((s,n)=>s+n.arrears,0),issued,returned,outstanding:issued-returned,gifts,harvest,externalCost,wages,foregone,earned,saved,pilots,rollouts,failed,negative,gateCalls,gateHolds,stock,held,used,householdTrace,horizons,journal,authority:'none',realSettlement:false};
}
function compareHouseholds(base,other){
 let harm=0,benefit=0;
 const sums={};
 for(let day=0;day<base.householdTrace.length;day++)for(const [id,v] of Object.entries(base.householdTrace[day])){
 const delta=other.householdTrace[day][id]-v;sums[id]=(sums[id]??0)+delta;
 if(sums[id]>0)harm++;else if(sums[id]<0)benefit++;
 }
 return {harm,benefit,finalHarm:Object.values(sums).filter(x=>x>0).length};
}
function benchmark(count=64,start=20000,shares=[60,20,20]){
 const regimes=['ordinary','correlated','prolonged','bad-technology','misleading-pilot','scarce-material','scarce-labor','no-market'],policies=['POOL','SPLIT','CULTIVATE','HARVEST'],rows=[],comparisons=[];
 for(const regime of regimes)for(let seed=start;seed<start+count;seed++){
  const w=scenario(seed,regime),runs=policies.map(p=>run(w,p,shares));
  for(const r of runs){const {journal,householdTrace,...rest}=r;rows.push(rest)}
  for(const r of runs.slice(1))comparisons.push({seed,regime,policy:r.policy,vsPool:compareHouseholds(runs[0],r),vsSplit:compareHouseholds(runs[1],r),unmetDelta:r.unmet-runs[1].unmet,householdDelta:r.householdUnmet-runs[1].householdUnmet});
 }
 const summary=policies.map(policy=>{const sub=rows.filter(r=>r.policy===policy),o={policy,runs:sub.length};for(const k of ['unmet','unmetDays','householdUnmet','finalArrears','outstanding','gifts','harvest','externalCost','wages','foregone','earned','saved','pilots','rollouts','failed','negative','gateCalls','gateHolds'])o[k]=sub.reduce((s,r)=>s+r[k],0);return o});
 const contrast=policies.slice(1).map(policy=>{const a=comparisons.filter(r=>r.policy===policy);return {policy,worlds:a.length,householdHarmVsPool:a.filter(r=>r.vsPool.harm>0).length,householdHarmVsSplit:a.filter(r=>r.vsSplit.harm>0).length,improvedTotalVsSplit:a.filter(r=>r.unmetDelta<0).length,tiedTotalVsSplit:a.filter(r=>r.unmetDelta===0).length,worseTotalVsSplit:a.filter(r=>r.unmetDelta>0).length}});
 return {worlds:regimes.length*count,executions:rows.length,shares,seedStart:start,summary,contrast,rows,comparisons};
}
function verify(){
 let checks=0;const ok=(v,m)=>{if(!v)throw Error(m);checks++};
 const w=scenario(20000,'correlated'),a=run(w,'CULTIVATE'),b=run(w,'SPLIT');
 ok(JSON.stringify(a)===JSON.stringify(run(w,'CULTIVATE')),'deterministic');
 ok(a.opening.hearth+a.opening.circulation+a.opening.cultivation+w.protectedPool===w.pool,'equal initial capital');
 ok(a.reserve.hearth===a.opening.hearth-a.gifts,'hearth isolated');
 ok(a.reserve.circulation===a.opening.circulation+a.returned-a.issued,'circulation isolated');
 ok(a.reserve.cultivation+a.escrow===a.opening.cultivation-a.externalCost-a.wages,'cultivation isolated');
 ok(compareHouseholds(b,a).harm===0,'household no harm relative to matched split');
 ok(b.gateCalls===0&&b.externalCost===0,'control does not cultivate');
 ok(a.authority==='none'&&!a.realSettlement,'no authority');
 ok(run(w,'CULTIVATE',[80,20,0]).rollouts===0,'zero cultivation reserve');
 const refuse=scenario(20001,'correlated');refuse.people.forEach(p=>p.workConsent=false);ok(run(refuse,'CULTIVATE').rollouts===0,'work consent');
 const no=scenario(20000,'no-market');ok(run(no,'HARVEST').earned===0&&run(no,'HARVEST').harvest===0,'no market no harvest');
 const scarce=scenario(20000,'scarce-labor');ok(run(scarce,'CULTIVATE').pilots===0&&run(scarce,'CULTIVATE').rollouts===0,'no rollout capacity no pilot');
 const f=scenario(20000,'bad-technology');ok(run(f,'CULTIVATE').earned===0&&run(f,'CULTIVATE').saved===0,'failed no benefits');
 const h=run(w,'HARVEST');ok(h.reserve.hearth===h.opening.hearth+h.harvest-h.gifts,'harvest credited once');
 const denied=scenario(20000,'correlated');denied.people.forEach(p=>p.harvestConsent=false);ok(run(denied,'HARVEST').harvest===0,'no forced harvest');
 ok(a.escrow===0&&Object.values(a.held).every(n=>n===0),'all stages closed at horizon');
 const r=benchmark();ok(r.worlds===512&&r.executions===2048,'matched benchmark');ok(r.contrast.filter(x=>x.policy!=='SPLIT').every(x=>x.householdHarmVsSplit===0),'all matched split household cuts');
 ok(r.summary.find(x=>x.policy==='CULTIVATE').rollouts>0,'nontrivial cultivation');
 ok(r.summary.find(x=>x.policy==='HARVEST').harvest>0,'nontrivial harvest');
 return {checks,...r};
}
export {scenario,run,compareHouseholds,benchmark,verify};
