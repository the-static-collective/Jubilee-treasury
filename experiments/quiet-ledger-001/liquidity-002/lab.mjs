// Synthetic-only comparative laboratory. No real-world effects.
function world(seed,shock){
 const kinds=['normal','correlated','prolonged','innovation-failure','late-return','no-market'];
 if(!Number.isInteger(seed)||seed<0||!kinds.includes(shock))throw Error('INVALID_WORLD');
 let x=seed+1;const rand=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
 const days=60;
 const people=Array.from({length:8},(_,i)=>({id:i,household:i<3,opening:2000+Math.floor(rand()*3000),reserve:500,lend:i>=3,work:i>=3&&i!==7,flows:Array.from({length:days},(_,d)=>{
 const stressed=shock!=='normal'&&d>=5&&d<(shock==='prolonged'?40:22);
 const pay=d%7===i%7?2600+Math.floor(rand()*700):0;
 return {income:stressed?(shock==='prolonged'?0:Math.floor(pay/4)):pay,need:300+Math.floor(rand()*80)+(stressed?100:0)};
 })}));
 const projects=[{id:'weatherize',cost:2000,lead:5,hours:8,kind:'save',rate:75,workers:[3,4],success:shock!=='innovation-failure'&&rand()>.15},{id:'repair',cost:1400,lead:4,hours:12,kind:'earn',rate:350,workers:[5,6],success:!['innovation-failure','no-market'].includes(shock)&&rand()>.25},{id:'tools',cost:1000,lead:3,hours:6,kind:'save',rate:40,workers:[3,5],success:shock!=='innovation-failure'&&rand()>.2}];
 return {schema:'synthetic-liquidity/v1',seed,shock,days,people,projects,pool:15000,floor:2000,market:shock==='no-market'?0:15000};
}
function simulate(w,policy){
 const ok=(x,m)=>{if(!x)throw Error(m)};
 ok(w.schema==='synthetic-liquidity/v1'&&['A','B','C','D','LATE'].includes(policy),'INVALID_RUN');
 const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=10000000;
 ok(Number.isInteger(w.days)&&w.days>=1&&w.days<=365&&w.people.length>0&&w.people.length<=32&&[w.pool,w.floor,w.market].every(valid)&&w.floor<=w.pool,'WORLD_BOUND');
 const people=w.people.map(p=>{ok(valid(p.opening)&&valid(p.reserve)&&p.flows.length===w.days&&p.flows.every(f=>valid(f.income)&&valid(f.need)),'INVALID_PERSON');return {...p,cash:p.opening,arrears:0}});
 ok(new Set(people.map(p=>p.id)).size===people.length,'DUPLICATE_PERSON');
 ok(new Set(w.projects.map(p=>p.id)).size===w.projects.length&&w.projects.every(p=>valid(p.cost)&&p.cost>0&&valid(p.rate)&&valid(p.hours)&&Number.isInteger(p.lead)&&p.lead>0&&p.workers.length>0&&new Set(p.workers).size===p.workers.length&&['save','earn'].includes(p.kind)&&typeof p.success==='boolean'),'INVALID_PROJECT');
 let pool=w.pool,market=w.market,income=0,paid=0,spent=0,unmet=0,unmetDays=0,householdUnmet=0,peak=0,loansOut=0,returned=0,savings=0,earned=0,hours=0,failed=0,capacityDays=0,collectiveDays=0,gifts=0,firstRecovery=null;
 const initial=pool+people.reduce((s,p)=>s+p.cash,0),loans=[],projects=[],journal=[];
 const log=(day,type,data)=>journal.push({day,type,...data});
 const active=()=>projects.filter(p=>p.state==='active');
 const ahead=(p,d)=>p.flows.slice(d+1,d+8).reduce((s,f)=>s+f.need,0);
 for(let d=0;d<w.days;d++){
  for(const p of projects.filter(p=>p.state==='pending'&&p.end===d)){p.state=p.success?'active':'failed';if(!p.success)failed++;log(d,'OBSERVED',{project:p.id,state:p.state})}
  const needs=new Map();
  for(const p of people){const f=p.flows[d];p.cash+=f.income;income+=f.income;const cut=Math.min(f.need,active().filter(x=>x.kind==='save').reduce((s,x)=>s+x.rate,0));savings+=cut;needs.set(p.id,f.need-cut)}
  for(const p of active().filter(p=>p.kind==='earn')){const n=people.find(n=>n.id===p.workers[0]);const amt=Math.min(market,p.rate);market-=amt;n.cash+=amt;income+=amt;earned+=amt}
  for(const p of people){const amt=Math.min(p.cash,needs.get(p.id));p.cash-=amt;paid+=amt;needs.set(p.id,needs.get(p.id)-amt)}
  const risk=people.filter(p=>p.cash<p.reserve+ahead(p,d)).length;
  const immediate=people.filter(p=>needs.get(p.id)>0).length;
  if(immediate>=Math.ceil(people.length/2))collectiveDays++;
  // First fund current essentials. Every strategy can use the same common budget.
  const order=[...people].sort((a,b)=>Number(b.household)-Number(a.household)||needs.get(b.id)-needs.get(a.id)||a.id-b.id);
  for(const p of order){const amt=Math.min(needs.get(p.id),pool-w.floor);if(amt){pool-=amt;paid+=amt;gifts+=amt;needs.set(p.id,needs.get(p.id)-amt);log(d,'GIFT',{to:p.id,cents:amt})}}
  if(policy!=='A')for(const b of order){
   if(b.household||!b.lend||loans.some(l=>l.to===b.id&&l.left>0))continue;
   for(const l of people){if(l.id===b.id||!l.lend||l.arrears||needs.get(l.id)>0)continue;const amt=Math.min(needs.get(b.id),Math.max(0,l.cash-l.reserve-ahead(l,d)),1000);if(amt){l.cash-=amt;paid+=amt;needs.set(b.id,needs.get(b.id)-amt);loansOut+=amt;loans.push({from:l.id,to:b.id,left:amt,due:d+7});log(d,'ADVANCE',{from:l.id,to:b.id,cents:amt})}if(!needs.get(b.id))break}
  }
  const short=people.filter(p=>needs.get(p.id)>0).length;
  for(const p of people){const n=needs.get(p.id);if(n){p.arrears+=n;unmet+=n;unmetDays++;if(p.household)householdUnmet+=n}const catchup=Math.min(p.arrears,Math.max(0,p.cash-p.reserve));p.arrears-=catchup;p.cash-=catchup;paid+=catchup}
  for(const l of loans){if(!l.left||d<l.due+(w.shock==='late-return'?10:0))continue;const b=people.find(p=>p.id===l.to),a=people.find(p=>p.id===l.from);if(b.arrears)continue;const amt=Math.min(l.left,Math.max(0,b.cash-b.reserve-ahead(b,d)));l.left-=amt;b.cash-=amt;a.cash+=amt;returned+=amt}
  // The early policy responds to reserve pressure; the late policy waits for
  // actual unmet needs. No policy reads hidden project success before launch.
  const trigger=policy==='C'?d===1:policy==='D'?d>=1&&risk>=Math.ceil(people.length/2):policy==='LATE'?short>=Math.ceil(people.length/2):false;
  if(trigger&&short===0){
   const busy=new Set(projects.filter(p=>p.state==='pending').flatMap(p=>p.workers));
   const eligible=w.projects.filter(p=>!projects.some(q=>q.id===p.id)&&d+p.lead<w.days&&p.cost<=pool-w.floor&&p.hours<=p.lead*p.workers.length*2&&p.workers.every(id=>people.some(n=>n.id===id&&n.work)&&!busy.has(id)));
   const chosen=policy==='C'?eligible.find(p=>p.id==='weatherize'):eligible.sort((a,b)=>((b.kind==='save'?b.rate*people.length:b.rate)/b.cost)-((a.kind==='save'?a.rate*people.length:a.rate)/a.cost)||a.id.localeCompare(b.id))[0];
   // C/D/LATE all retain an additional forward aid buffer; reserve never spent.
   if(chosen&&pool-w.floor-chosen.cost>=Math.min(2000,people.length*250)){
    pool-=chosen.cost;spent+=chosen.cost;hours+=chosen.hours;projects.push({...chosen,state:'pending',end:d+chosen.lead});log(d,'LAUNCH',{project:chosen.id,cost:chosen.cost,end:d+chosen.lead});
   }
  }
  const arrears=people.reduce((s,p)=>s+p.arrears,0);peak=Math.max(peak,arrears);if(d>=5&&firstRecovery===null&&arrears===0&&short===0)firstRecovery=d;capacityDays+=active().length;
  ok(pool>=w.floor&&market>=0&&people.every(p=>p.cash>=0&&p.arrears>=0),'NEGATIVE_RESOURCE');
  ok(initial+income-paid-spent===pool+people.reduce((s,p)=>s+p.cash,0),'CASH_CONSERVATION');
  ok(loansOut-returned===loans.reduce((s,l)=>s+l.left,0),'PRINCIPAL_CONSERVATION');
 }
 return {policy,seed:w.seed,shock:w.shock,unmet,unmetDays,householdUnmet,peak,finalArrears:people.reduce((s,p)=>s+p.arrears,0),firstRecovery,collectiveDays,loansOut,returned,outstanding:loansOut-returned,spent,hours,failed,capacityDays,savings,earned,gifts,remainingPool:pool,remainingMarket:market,finalCash:pool+people.reduce((s,p)=>s+p.cash,0),projects:projects.map(p=>({id:p.id,state:p.state,end:p.end})),journal,authority:'none',realSettlement:false};
}
function benchmark(count=64){
 const shocks=['normal','correlated','prolonged','innovation-failure','late-return','no-market'],policies=['A','B','C','D','LATE'],rows=[];
 for(const shock of shocks)for(let seed=0;seed<count;seed++){const w=world(seed,shock);for(const policy of policies){const {journal,...r}=simulate(w,policy);rows.push(r)}}
 const summary=policies.map(policy=>{const r=rows.filter(x=>x.policy===policy);const o={policy,runs:r.length};for(const k of ['unmet','unmetDays','householdUnmet','finalArrears','outstanding','spent','hours','failed','capacityDays','savings','earned','finalCash'])o[k]=r.reduce((s,x)=>s+x[k],0);return o});
 const comparisons=shocks.map(shock=>{const base=rows.filter(r=>r.shock===shock&&r.policy==='A'),d=rows.filter(r=>r.shock===shock&&r.policy==='D');return {shock,better:d.filter((r,i)=>r.unmet<base[i].unmet).length,tie:d.filter((r,i)=>r.unmet===base[i].unmet).length,worse:d.filter((r,i)=>r.unmet>base[i].unmet).length}});
 return {worlds:count*shocks.length,executions:rows.length,summary,comparisons,rows};
}
function verify(){
 let checks=0;const ok=(x,m)=>{if(!x)throw Error(m);checks++};
 const w=world(0,'correlated'),runs=['A','B','C','D','LATE'].map(p=>simulate(w,p));
 ok(JSON.stringify(w)===JSON.stringify(world(0,'correlated')),'determinism world');ok(JSON.stringify(runs[3])===JSON.stringify(simulate(w,'D')),'determinism run');
 ok(runs[0].loansOut===0&&runs[0].spent===0,'control A');ok(runs[1].spent===0,'control B');ok(runs.every(r=>r.authority==='none'&&!r.realSettlement),'no authority');ok(runs.every(r=>r.outstanding===r.loansOut-r.returned),'principal');ok(runs.every(r=>r.remainingPool>=w.floor),'reserve');ok(runs.every(r=>r.earned+r.remainingMarket===w.market),'external market');
 const fail=simulate(world(1,'innovation-failure'),'C');ok(fail.savings===0&&fail.earned===0,'failed no yield');ok(fail.spent>0&&fail.failed>0,'failed costs retained');
 const no=simulate(world(0,'no-market'),'D');ok(no.earned===0,'no external demand');const refuse=world(0,'correlated');refuse.people.forEach(p=>p.work=false);ok(simulate(refuse,'D').spent===0&&simulate(refuse,'C').spent===0,'work consent');refuse.people.forEach(p=>p.lend=false);ok(simulate(refuse,'B').loansOut===0,'loan consent');const poor=world(0,'correlated');poor.pool=poor.floor;ok(simulate(poor,'D').spent===0,'no funding no project');
 const b=benchmark();ok(b.worlds===384&&b.executions===1920,'matched count');ok(b.comparisons.every(c=>c.better+c.tie+c.worse===64),'complete outcomes');ok(b.summary.find(x=>x.policy==='LATE').spent===0,'late trigger blocked by current unmet need guard');
 return {checks,...b};
}
export {world,simulate,benchmark,verify};
