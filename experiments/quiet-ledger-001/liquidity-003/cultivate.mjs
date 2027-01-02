// Synthetic-only, bounded compositional cultivation laboratory; no real-world effects.
function makeWorld(seed,regime){
 const regimes=['ordinary','correlated','prolonged','bad-technology','misleading-pilot','scarce-material','scarce-labor','no-market'];
 if(!Number.isSafeInteger(seed)||seed<0||seed>1000000||!regimes.includes(regime))throw Error('INVALID_WORLD');
 const draw=(...parts)=>{let h=2166136261;for(const c of [seed,...parts].join('|'))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>16;h=Math.imul(h,2246822507);h^=h>>>13;return (h>>>0)/4294967296};
 const days=90;
 const people=Array.from({length:8},(_,i)=>({id:i,role:i<3?'household':'business',opening:1600+Math.floor(draw('opening',i)*3500),reserve:500,skills:i===3?['repair','thermal']:i===4?['thermal','fabricate']:i===5?['repair','digital']:i===6?['digital','fabricate']:[],workConsent:i>=3&&i<=6,lendConsent:i>=3,flows:Array.from({length:days},(_,d)=>{
 const shock=regime!=='ordinary'&&d>=5&&d<(regime==='prolonged'?55:27);
 const regular=d%7===i%7?2200+Math.floor(draw('income',i,d)*1300):0;
 return {income:shock?(regime==='prolonged'?0:Math.floor(regular*.3)):regular,need:310+Math.floor(draw('need',i,d)*90)+(shock?90:0),hours:i>=3&&i<=6?(regime==='scarce-labor'?1:3):0,outsideRate:i>=3&&i<=6?Math.floor(draw('outside',i,d)*65):0};
 })}));
 const stock={insulation:regime==='scarce-material'?1:8,parts:regime==='scarce-material'?1:10,boards:regime==='scarce-material'?1:8};
 const recipes=[
 {id:'weatherize',skills:['thermal','fabricate'],material:'insulation',quantity:3,pilotQuantity:1,cost:950,pilotCost:180,lead:4,pilotLead:2,kind:'save',rate:75},
 {id:'repair',skills:['repair','digital'],material:'parts',quantity:3,pilotQuantity:1,cost:650,pilotCost:140,lead:3,pilotLead:2,kind:'earn',rate:300},
 {id:'shared-tools',skills:['repair','fabricate'],material:'boards',quantity:2,pilotQuantity:1,cost:480,pilotCost:110,lead:3,pilotLead:1,kind:'save',rate:55}
 ];
 const outcomes={};
 for(const r of recipes)for(let target=0;target<8;target++){
 const k=r.id+':'+target,success=regime!=='bad-technology'&&draw('success',k)>(regime==='ordinary'?.20:.32);
 const signal=regime==='misleading-pilot'?!success:draw('signal',k)<.85?success:!success;
 outcomes[k]={success,signal,rate:Math.floor(r.rate*(.5+draw('yield',k)))};
 }
 return {schema:'jubilee.cultivation.synthetic/v1',seed,regime,days,people,stock,recipes,outcomes,pool:16000,protectedPool:2500,market:regime==='no-market'?0:20000};
}
function discover(w){
 if(w.schema!=='jubilee.cultivation.synthetic/v1')throw Error('SYNTHETIC_ONLY');
 const result=[];
 for(const r of w.recipes)for(const target of w.people){
 if(r.kind==='earn'&&target.role!=='business')continue;
 const teams=[];
 for(const a of w.people)for(const b of w.people)if(a.id!==b.id&&a.workConsent&&b.workConsent&&a.skills.includes(r.skills[0])&&b.skills.includes(r.skills[1]))teams.push([a.id,b.id]);
 if(teams.length)result.push({id:r.id+':'+target.id,recipe:r.id,target:target.id,kind:r.kind,rate:r.rate,material:r.material,quantity:r.quantity,pilotQuantity:r.pilotQuantity,cost:r.cost,pilotCost:r.pilotCost,lead:r.lead,pilotLead:r.pilotLead,teams});
 }
 return result;
}
function simulate(w,policy){
 const assert=(x,m)=>{if(!x)throw Error(m)},valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=10000000;
 assert(w.schema==='jubilee.cultivation.synthetic/v1'&&['CONTROL','DIRECT','PILOT','ADAPT'].includes(policy),'INVALID_RUN');
 assert(Number.isInteger(w.days)&&w.days>=1&&w.days<=365&&w.people.length>0&&w.people.length<=32&&[w.pool,w.protectedPool,w.market].every(valid)&&w.pool>=w.protectedPool,'INVALID_WORLD');
 assert(w.people.every(p=>valid(p.opening)&&valid(p.reserve)&&p.flows.length===w.days&&p.flows.every(f=>[f.income,f.need,f.hours,f.outsideRate].every(valid)))&&new Set(w.people.map(p=>p.id)).size===w.people.length,'INVALID_PEOPLE');
 assert(Object.values(w.stock).every(valid)&&w.recipes.every(r=>[r.cost,r.pilotCost,r.quantity,r.pilotQuantity,r.lead,r.pilotLead,r.rate].every(n=>valid(n)&&n>0)&&Object.hasOwn(w.stock,r.material)),'INVALID_RECIPES');
 const candidates=discover(w), p=w.people.map(x=>({...x,cash:x.opening,arrears:0})),stock={...w.stock},jobs=new Map(),loans=[],journal=[];
 const get=id=>p.find(x=>x.id===id), initial=w.pool+p.reduce((s,x)=>s+x.cash,0);
 let pool=w.pool,market=w.market,externalIn=0,paid=0,externalCost=0,wages=0,foregone=0,hoursUsed=0,unmet=0,unmetDays=0,householdUnmet=0,gifts=0,issued=0,returned=0,earned=0,saved=0,pilots=0,rollouts=0,failed=0,positiveSignals=0,falseSignals=0,thresholdDays=0;
 const record=(day,type,fields)=>journal.push({day,type,...fields});
 const used=Object.fromEntries(Object.keys(stock).map(k=>[k,0]));
 const horizons=[];
 for(let day=0;day<w.days;day++){
 const hours=new Map(p.map(x=>[x.id,x.flows[day].hours]));
 for(const [id,j] of jobs)if(j.end===day&&['pilot-running','rollout-running'].includes(j.state)){
 const o=w.outcomes[id];assert(o&&typeof o.success==='boolean'&&typeof o.signal==='boolean'&&valid(o.rate),'OUTCOME_MISSING');
 if(j.state==='pilot-running'){j.state=o.signal?'pilot-positive':'pilot-negative';if(o.signal)positiveSignals++;if(o.signal!==o.success)falseSignals++;record(day,'PILOT_OBSERVED',{id,positive:o.signal})}
 else{j.state=o.success?'active':'failed';if(!o.success)failed++;record(day,'ROLLOUT_OBSERVED',{id,success:o.success})}
 }
 const needs=new Map();
 for(const x of p){const f=x.flows[day];x.cash+=f.income;externalIn+=f.income;const reduction=Math.min(f.need,[...jobs.values()].filter(j=>j.state==='active'&&j.c.kind==='save'&&j.c.target===x.id).reduce((s,j)=>s+w.outcomes[j.c.id].rate,0));saved+=reduction;needs.set(x.id,f.need-reduction)}
 for(const j of jobs.values())if(j.state==='active'&&j.c.kind==='earn'){const n=Math.min(market,w.outcomes[j.c.id].rate);market-=n;get(j.c.target).cash+=n;externalIn+=n;earned+=n}
 for(const x of p){const n=Math.min(x.cash,needs.get(x.id));x.cash-=n;paid+=n;needs.set(x.id,needs.get(x.id)-n)}
 const ahead=x=>x.flows.slice(day+1,day+8).reduce((s,f)=>s+f.need,0);
 const pressure=p.filter(x=>x.cash<x.reserve+ahead(x)).length;
 if(pressure>=Math.ceil(p.length/2))thresholdDays++;
 const order=[...p].sort((a,b)=>Number(b.role==='household')-Number(a.role==='household')||needs.get(b.id)-needs.get(a.id)||a.id-b.id);
 for(const x of order){const n=Math.min(needs.get(x.id),pool-w.protectedPool);pool-=n;paid+=n;gifts+=n;needs.set(x.id,needs.get(x.id)-n)}
 // All policies share the same principal-only assistance rule.
 for(const b of order){if(!b.lendConsent||b.role!=='business'||loans.some(l=>l.to===b.id&&l.left>0))continue;for(const l of p){if(l.id===b.id||!l.lendConsent||l.arrears||needs.get(l.id)>0)continue;const n=Math.min(needs.get(b.id),Math.max(0,l.cash-l.reserve-ahead(l)),750);if(n){l.cash-=n;paid+=n;issued+=n;needs.set(b.id,needs.get(b.id)-n);loans.push({from:l.id,to:b.id,left:n,due:day+7})}if(!needs.get(b.id))break}}
 const short=p.filter(x=>needs.get(x.id)>0).length;
 for(const x of p){const n=needs.get(x.id);if(n){x.arrears+=n;unmet+=n;unmetDays++;if(x.role==='household')householdUnmet+=n}const catchup=Math.min(x.arrears,Math.max(0,x.cash-x.reserve));x.cash-=catchup;x.arrears-=catchup;paid+=catchup}
 for(const l of loans){if(!l.left||day<l.due)continue;const b=get(l.to),a=get(l.from);if(b.arrears)continue;const n=Math.min(l.left,Math.max(0,b.cash-b.reserve-ahead(b)));b.cash-=n;a.cash+=n;l.left-=n;returned+=n}
 // Select from discovered combinations, never from hidden success/yield.
 // Workers are paid from the common budget; outside opportunity is finite.
 const trigger=policy!=='CONTROL'&&day>=1&&pressure>=Math.ceil(p.length/2)&&short===0;
 if(trigger){
 const options=[];
 for(const c of candidates){
 const existing=jobs.get(c.id);
 let stage=policy==='DIRECT'?'rollout':existing?.state==='pilot-positive'?'rollout':'pilot';
 if(existing&&existing.state!=='pilot-positive')continue;
 if(existing&&policy==='DIRECT')continue;
 // No duplicate recipe/target; a failed or negative pilot remains recorded.
 const quantity=stage==='pilot'?c.pilotQuantity:c.quantity,cost=stage==='pilot'?c.pilotCost:c.cost,lead=stage==='pilot'?c.pilotLead:c.lead,perWorker=stage==='pilot'?1:2;
 if(day+lead>=w.days||stock[c.material]<quantity)continue;
 const beneficiary=get(c.target);if(c.kind==='earn'&&market===0)continue;
 for(const team of c.teams){
 if(!team.every(id=>get(id).workConsent&&hours.get(id)>=perWorker))continue;
 const wage=team.length*perWorker*70,opportunity=team.reduce((s,id)=>s+perWorker*get(id).flows[day].outsideRate,0),cashCost=cost+wage;
 const buffer=policy==='ADAPT'?Math.min(3500,Math.max(1200,p.length*200+pressure*150)):1600;
 if(pool-w.protectedPool-cashCost<buffer)continue;
 const expectedDays=Math.min(21,w.days-day-lead),expectedGross=c.kind==='earn'?Math.min(market,c.rate*expectedDays):c.rate*expectedDays;
 const conservative=expectedGross*(policy==='ADAPT'?.55:.8),remainingCost=stage==='pilot'?c.cost+c.teams[0].length*2*70:0;
 const score=(conservative-cashCost-opportunity-remainingCost)/(cashCost+opportunity);
 if(policy==='ADAPT'&&score<=0)continue;
 options.push({c,stage,team,quantity,cost,lead,perWorker,wage,opportunity,score,urgency:beneficiary.arrears+Math.max(0,beneficiary.reserve-beneficiary.cash)});
 }
 }
 options.sort((a,b)=>b.score-a.score||b.urgency-a.urgency||a.c.id.localeCompare(b.c.id)||a.team.join(',').localeCompare(b.team.join(',')));
 const o=options[0];
 if(o){const {c,stage,team,quantity,cost,lead,perWorker,wage}=o;pool-=cost+wage;externalCost+=cost;wages+=wage;stock[c.material]-=quantity;used[c.material]+=quantity;for(const id of team){hours.set(id,hours.get(id)-perWorker);get(id).cash+=perWorker*70;hoursUsed+=perWorker;foregone+=perWorker*get(id).flows[day].outsideRate}
 if(stage==='pilot')pilots++;else rollouts++;
 jobs.set(c.id,{c,state:stage+'-running',end:day+lead});record(day,'LAUNCH',{id:c.id,stage,team,cost,wage,quantity,material:c.material,end:day+lead})}
 }
 for(const x of p){const n=hours.get(x.id)*x.flows[day].outsideRate;x.cash+=n;externalIn+=n}
 assert(pool>=w.protectedPool&&market>=0&&p.every(x=>x.cash>=0&&x.arrears>=0)&&Object.values(stock).every(n=>n>=0),'NEGATIVE_RESOURCE');
 assert(initial+externalIn-paid-externalCost===pool+p.reduce((s,x)=>s+x.cash,0),'CASH_CONSERVATION');
 assert(issued-returned===loans.reduce((s,l)=>s+l.left,0),'PRINCIPAL_CONSERVATION');
 assert(Object.keys(stock).every(k=>stock[k]+used[k]===w.stock[k]),'MATERIAL_CONSERVATION');
 assert(earned+market===w.market,'MARKET_CONSERVATION');
 if([6,29,59,89].includes(day)||day===w.days-1)horizons.push({day:day+1,unmet,unmetDays,arrears:p.reduce((s,x)=>s+x.arrears,0),outstanding:issued-returned});
 }
 return {seed:w.seed,regime:w.regime,policy,candidates:candidates.length,unmet,unmetDays,householdUnmet,finalArrears:p.reduce((s,x)=>s+x.arrears,0),outstanding:issued-returned,issued,returned,externalCost,wages,foregone,hoursUsed,pilots,rollouts,failed,positiveSignals,falseSignals,active:[...jobs.values()].filter(j=>j.state==='active').length,saved,earned,gifts,thresholdDays,remainingPool:pool,remainingMarket:market,stock,used,horizons,journal,authority:'none',realSettlement:false};
}
function benchmark(count=64,start=10000){
 const regimes=['ordinary','correlated','prolonged','bad-technology','misleading-pilot','scarce-material','scarce-labor','no-market'],policies=['CONTROL','DIRECT','PILOT','ADAPT'],rows=[];
 for(const regime of regimes)for(let seed=start;seed<start+count;seed++){const w=makeWorld(seed,regime);for(const policy of policies){const {journal,...r}=simulate(w,policy);rows.push(r)}}
 const summary=policies.map(policy=>{const subset=rows.filter(r=>r.policy===policy),o={policy,runs:subset.length};for(const key of ['unmet','unmetDays','householdUnmet','finalArrears','outstanding','externalCost','wages','foregone','hoursUsed','pilots','rollouts','failed','active','saved','earned'])o[key]=subset.reduce((s,r)=>s+r[key],0);return o});
 const comparisons=regimes.map(regime=>{const control=rows.filter(r=>r.regime===regime&&r.policy==='CONTROL'),a=rows.filter(r=>r.regime===regime&&r.policy==='ADAPT');return {regime,better:a.filter((r,i)=>r.unmet<control[i].unmet).length,tie:a.filter((r,i)=>r.unmet===control[i].unmet).length,worse:a.filter((r,i)=>r.unmet>control[i].unmet).length}});
 return {worlds:count*regimes.length,executions:rows.length,seedStart:start,summary,comparisons,rows};
}
function verify(){
 let checks=0;const ok=(v,m)=>{if(!v)throw Error(m);checks++};
 const w=makeWorld(1,'correlated'),d=discover(w),a=simulate(w,'ADAPT');
 ok(d.length>0&&d.every(x=>x.teams.length>0),'discovered teams');
 ok(JSON.stringify(w)===JSON.stringify(makeWorld(1,'correlated')),'world deterministic');
 ok(JSON.stringify(a)===JSON.stringify(simulate(w,'ADAPT')),'simulation deterministic');
 const altered=JSON.parse(JSON.stringify(w));for(const o of Object.values(altered.outcomes)){o.success=!o.success;o.signal=!o.signal}ok(JSON.stringify(discover(altered))===JSON.stringify(d),'no outcome leakage into discovery');
 const direct=simulate(w,'DIRECT'),control=simulate(w,'CONTROL');ok(control.externalCost===0&&control.wages===0&&control.hoursUsed===0,'control');
 ok(direct.pilots===0,'direct no pilots');ok([a,direct,control].every(r=>r.authority==='none'&&!r.realSettlement),'no authority');
 ok(a.outstanding===a.issued-a.returned,'principal');ok(a.earned+a.remainingMarket===w.market,'market');ok(Object.keys(w.stock).every(k=>a.stock[k]+a.used[k]===w.stock[k]),'material');
 ok(a.wages===a.hoursUsed*70,'wage compensation');ok(a.foregone>=0,'opportunity cost tracked');
 const no=makeWorld(2,'no-market');ok(simulate(no,'DIRECT').earned===0,'no market');
 const fail=makeWorld(2,'bad-technology');const f=simulate(fail,'DIRECT');ok(f.active===0&&f.saved===0&&f.earned===0,'failed no yield');ok(f.rollouts>0&&f.externalCost>0,'failed expense retained');
 const refusal=makeWorld(1,'correlated');refusal.people.forEach(x=>x.workConsent=false);ok(discover(refusal).length===0&&simulate(refusal,'ADAPT').externalCost===0,'consent');
 const material=makeWorld(1,'correlated');for(const k of Object.keys(material.stock))material.stock[k]=0;ok(simulate(material,'DIRECT').rollouts===0,'no materials');
 const labor=makeWorld(1,'scarce-labor');ok(simulate(labor,'DIRECT').rollouts===0,'no labor');
 const poor=makeWorld(1,'correlated');poor.pool=poor.protectedPool;ok(simulate(poor,'ADAPT').externalCost===0,'no capital');
 const b=benchmark(64,10000);ok(b.worlds===512&&b.executions===2048,'matched benchmark');ok(b.comparisons.every(x=>x.better+x.tie+x.worse===64),'complete outcomes');
 ok(b.rows.every(r=>r.horizons.map(x=>x.day).join(',')==='7,30,60,90'),'multi horizon');
 return {checks,...b};
}
export {makeWorld,discover,simulate,benchmark,verify};
