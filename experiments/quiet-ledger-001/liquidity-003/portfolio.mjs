// Exact small synthetic proposal portfolio. Expected values are assumptions, not evidence or spend authority.
function selectPortfolio(input){
 const req=(v,m)=>{if(!v)throw Error(m)},int=(v,min=0,max=1000000)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const {cash,protectedReserve,essentialCommitments,downsideBudget,resources,projects}=input;
 req(input.mode==='synthetic-only'&&[cash,protectedReserve,essentialCommitments,downsideBudget].every(x=>int(x)),'INVALID_BUDGET');
 req(resources&&Object.values(resources).every(x=>int(x))&&Array.isArray(projects)&&projects.length<=12,'INVALID_RESOURCES');
 const budget=Math.max(0,Math.min(downsideBudget,cash-protectedReserve-essentialCommitments));
 const exact=(a,b)=>Object.keys(a).sort().join(',')===b.sort().join(',');
 const ids=new Set(),options=[];
 for(const p of projects){
 req(p&&exact(p,['id','consent','successBps','sensitivityBps','specificityBps','directBenefit','delayedBenefit','directCost','pilotCost','directResources','pilotResources','householdDisplacement'])&&typeof p.id==='string'&&p.id&&!ids.has(p.id),'INVALID_PROJECT');ids.add(p.id);
 req([p.successBps,p.sensitivityBps,p.specificityBps].every(x=>int(x,0,10000))&&[p.directBenefit,p.delayedBenefit,p.directCost,p.pilotCost,p.householdDisplacement].every(x=>int(x))&&p.delayedBenefit<=p.directBenefit&&p.directCost>0&&p.pilotCost>0,'INVALID_TERMS');
 for(const r of [p.directResources,p.pilotResources])req(r&&Object.entries(r).every(([k,v])=>Object.hasOwn(resources,k)&&int(v)),'INVALID_RESOURCE_REQUIREMENT');
 if(p.consent!==true||p.householdDisplacement>0){options.push([]);continue}
 const q=p.successBps,t=p.sensitivityBps,s=p.specificityBps;
 // Integer scale 1e8: expected benefit/cost in cents, without rounding.
 const directScore=q*10000*p.directBenefit-100000000*p.directCost;
 const positive=q*t+(10000-q)*(10000-s);
 const pilotScore=q*t*p.delayedBenefit-positive*p.directCost-100000000*p.pilotCost;
 const combine=Object.fromEntries(Object.keys(resources).map(k=>[k,(p.directResources[k]??0)+(p.pilotResources[k]??0)]));
 const choices=[{id:p.id,mode:'DIRECT',cost:p.directCost,resources:p.directResources,score:directScore},{id:p.id,mode:'PILOT',cost:p.directCost+p.pilotCost,resources:combine,score:pilotScore}];
 options.push(choices.filter(c=>c.score>0&&c.cost<=budget&&Object.entries(c.resources).every(([k,v])=>v<=resources[k])));
 }
 let best={score:0,cost:0,selection:[],used:{}},visited=0;
 function walk(i,cost,score,selection,used){
 visited++;
 if(i===options.length){
 if(score>best.score||(score===best.score&&cost<best.cost))best={score,cost,selection:[...selection],used:{...used}};
 return;
 }
 walk(i+1,cost,score,selection,used);
 for(const o of options[i]){
 if(cost+o.cost>budget||Object.entries(o.resources).some(([k,v])=>(used[k]??0)+v>resources[k]))continue;
 const next={...used};for(const [k,v] of Object.entries(o.resources))next[k]=(next[k]??0)+v;
 walk(i+1,cost+o.cost,score+o.score,[...selection,{id:o.id,mode:o.mode,worstCaseCash:o.cost,expectedNetCents:o.score/1e8}],next);
 }
 }
 walk(0,0,0,[],{});
 return {status:best.selection.length?'CANDIDATE_REVIEW':'HOLD',budget,worstCaseCash:best.cost,expectedNetCents:best.score/1e8,selection:best.selection,resourcesReserved:best.used,visited,authority:'none',realSettlement:false};
}
function verifyGate(){
 let count=0;const ok=(x,m)=>{if(!x)throw Error(m);count++};
 const p=(id,patch={})=>({id,consent:true,successBps:5000,sensitivityBps:10000,specificityBps:10000,directBenefit:4000,delayedBenefit:3800,directCost:1800,pilotCost:100,directResources:{hours:2,parts:2},pilotResources:{hours:1,parts:1},householdDisplacement:0,...patch});
 const base={mode:'synthetic-only',cash:8000,protectedReserve:2000,essentialCommitments:2000,downsideBudget:4000,resources:{hours:6,parts:6},projects:[p('a'),p('b')]};
 const r=selectPortfolio(base);ok(r.selection.length===2&&r.selection.every(x=>x.mode==='PILOT'),'good signals improve staged value');ok(r.worstCaseCash===3800&&r.resourcesReserved.parts===6,'rollout fully reserved');ok(r.expectedNetCents===1800,'expected arithmetic');
 const change=(patch)=>selectPortfolio({...base,...patch});
 ok(change({projects:[p('a',{sensitivityBps:5000,specificityBps:5000})]}).selection[0].mode==='DIRECT','bad signal favors direct');
 ok(change({cash:3900}).status==='HOLD','essential reserve protects');
 ok(change({downsideBudget:1799}).status==='HOLD','loss budget');
 ok(change({resources:{hours:2,parts:2}}).selection[0].mode==='DIRECT','pilot cannot reserve rollout');
 ok(change({projects:[p('a',{householdDisplacement:1})]}).status==='HOLD','no household displacement');
 ok(change({projects:[p('a',{consent:false})]}).status==='HOLD','consent');
 ok(change({projects:[p('a',{successBps:0})]}).status==='HOLD','no viable outcome');
 ok(change({projects:[p('a'),p('b')],resources:{hours:3,parts:3}}).selection.length===1,'no duplicate resource use');
 const competing=change({projects:[p('large',{successBps:10000,directCost:3500,directBenefit:5500,delayedBenefit:5000}),p('small-a',{successBps:10000,directCost:1900,directBenefit:3100,delayedBenefit:3000}),p('small-b',{successBps:10000,directCost:1900,directBenefit:3100,delayedBenefit:3000})]});
 ok(competing.selection.map(x=>x.id).sort().join(',')==='small-a,small-b','exact portfolio beats one large action');
 ok(r.authority==='none'&&!r.realSettlement,'no authority');
 let refused=false;try{change({projects:[p('same'),p('same')]})}catch{refused=true}ok(refused,'duplicate identity');
 return {checks:count,example:r,competing};
}
export {selectPortfolio,verifyGate};
