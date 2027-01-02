// Bounded synthetic creative gravity. Proposals only; no reservation, money, title or real compatibility claims.
function field(w,policy){
 const ok=(x,m)=>{if(!x)throw Error(m)},int=n=>Number.isSafeInteger(n)&&n>=0&&n<=100000;
 ok(w.mode==='synthetic-only'&&['FIRST','GREEDY','GRAVITY'].includes(policy),'INVALID_MODE');
 ok(Array.isArray(w.parts)&&w.parts.length<=16&&Array.isArray(w.projects)&&w.projects.length<=8&&int(w.cash)&&int(w.floor)&&w.cash>=w.floor,'BOUND');
 const unique=a=>new Set(a.map(x=>x.id)).size===a.length;
 ok(unique(w.parts)&&unique(w.projects),'DUPLICATE_ID');
 ok(w.parts.every(p=>typeof p.id==='string'&&p.id&&typeof p.kind==='string'&&typeof p.owner==='string'&&int(p.cost)&&int(p.quality)&&p.quality<=4&&Array.isArray(p.slots)&&new Set(p.slots).size===p.slots.length&&p.slots.every(s=>typeof s==='string')&&typeof p.consent==='boolean'&&typeof p.tested==='boolean'),'INVALID_PART');
 ok(w.projects.every(p=>typeof p.id==='string'&&p.id&&Array.isArray(p.needs)&&p.needs.length>=1&&p.needs.length<=3&&p.needs.every(n=>typeof n.kind==='string'&&int(n.minQuality)&&typeof n.slot==='string')&&int(p.benefit)&&int(p.priority)&&int(p.deadline)&&int(p.cost)&&typeof p.consent==='boolean'),'INVALID_PROJECT');
 const routes=[],missing=[];
 for(const p of w.projects){
  if(!p.consent){missing.push({project:p.id,reason:'OWNER_REFUSED'});continue}
  const options=p.needs.map(n=>w.parts.filter(a=>a.consent&&a.tested&&a.kind===n.kind&&a.quality>=n.minQuality&&a.slots.includes(n.slot)).map(a=>({part:a.id,slot:n.slot,cost:a.cost})));
  if(options.some(a=>!a.length)){missing.push({project:p.id,reason:'MISSING_COMPATIBLE_PART',needs:p.needs.filter((_,i)=>!options[i].length)});continue}
  const choices=[];
  function combine(i,items){
   if(i===options.length){const cost=p.cost+items.reduce((s,x)=>s+x.cost,0);if(cost<=w.cash-w.floor)choices.push({project:p.id,items:[...items],cost,benefit:p.benefit,priority:p.priority,deadline:p.deadline});return}
   for(const a of options[i])if(!items.some(x=>x.part===a.part&&x.slot===a.slot))combine(i+1,[...items,a]);
  }
  combine(0,[]);if(!choices.length)missing.push({project:p.id,reason:'CAPACITY_OR_BUDGET'});
  routes.push(...choices);
 }
 const keys=r=>r.items.map(x=>JSON.stringify([x.part,x.slot]));
 const score=a=>({priority:a.reduce((s,r)=>s+r.priority,0),benefit:a.reduce((s,r)=>s+r.benefit,0),cost:a.reduce((s,r)=>s+r.cost,0)});
 const budget=w.cash-w.floor;
 const compare=(a,b)=>a.priority-b.priority||a.benefit-b.benefit||b.cost-a.cost;
 let selection=[],visited=0,truncated=false;
 const fits=(r,s)=>!s.some(x=>x.project===r.project)&&score(s).cost+r.cost<=budget&&!keys(r).some(k=>s.some(x=>keys(x).includes(k)));
 const sorted=[...routes].sort((a,b)=>b.priority-a.priority||b.benefit/(1+b.cost)-a.benefit/(1+a.cost)||a.deadline-b.deadline||a.project.localeCompare(b.project));
 if(policy!=='GRAVITY'){for(const r of policy==='FIRST'?routes:sorted)if(fits(r,selection))selection.push(r)}
 else{
  // Start from feasible greedy incumbent; enumerate project options with hard work cap.
  for(const r of sorted)if(fits(r,selection))selection.push(r);
  const by=w.projects.map(p=>sorted.filter(r=>r.project===p.id));
  function visit(i,s){
   if(++visited>50000){truncated=true;return}
   if(i===by.length){if(compare(score(s),score(selection))>0)selection=[...s];return}
   for(const r of by[i]){if(truncated)break;if(fits(r,s))visit(i+1,[...s,r])}
   if(!truncated)visit(i+1,s);
  }
  visit(0,[]);
 }
 const totals=score(selection),used=selection.flatMap(keys);
 ok(new Set(used).size===used.length&&totals.cost<=budget,'ALLOCATION_BREACH');
 const unselected=w.projects.filter(p=>!selection.some(r=>r.project===p.id)).map(p=>({project:p.id,reason:missing.find(m=>m.project===p.id)?.reason??'COMPETING_USE_OR_BUDGET'}));
 const attracted=new Map();
 for(const m of missing.filter(m=>m.needs))for(const n of m.needs){const k=JSON.stringify([n.kind,n.minQuality,n.slot]);const v=attracted.get(k)??{kind:n.kind,minQuality:n.minQuality,slot:n.slot,projects:[]};if(!v.projects.includes(m.project))v.projects.push(m.project);attracted.set(k,v)}
 return {policy,status:selection.length?'CANDIDATE_REVIEW':'HOLD',selection,totals,unselected,missing,attractors:[...attracted.values()],visited,truncated,optimal:policy==='GRAVITY'&&!truncated,authority:'none',realSettlement:false};
}
function fixture(seed,stress){
 let x=seed+1;const rand=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
 const kinds=['power','compute','frame','tool'],slots=['am','pm'];
 const parts=Array.from({length:12},(_,i)=>({id:'part-'+i,kind:kinds[i%4],owner:'owner-'+i%3,cost:20+Math.floor(rand()*90),quality:1+Math.floor(rand()*4),consent:stress!=='refusal'||i%3!==0,tested:stress!=='unverified'||i%2===0,slots:stress==='congestion'?['am']:slots}));
 const projects=Array.from({length:7},(_,i)=>({id:'project-'+i,priority:i<2?3:0,benefit:100+Math.floor(rand()*400),deadline:1+Math.floor(rand()*7),cost:20+Math.floor(rand()*70),consent:true,needs:Array.from({length:1+Math.floor(rand()*3)},(_,j)=>({kind:kinds[Math.floor(rand()*4)],minQuality:1+Math.floor(rand()*3),slot:stress==='congestion'?'am':slots[Math.floor(rand()*2)]}))}));
 return {mode:'synthetic-only',cash:stress==='scarcity'?250:700,floor:100,parts,projects};
}
function verify(){
 let checks=0;const ok=(x,m)=>{if(!x)throw Error(m);checks++};
 const p={id:'tool',kind:'tool',owner:'a',cost:10,quality:4,consent:true,tested:true,slots:['am','pm']};
 const make=(id,slot,priority,benefit)=>({id,priority,benefit,deadline:1,cost:0,consent:true,needs:[{kind:'tool',minQuality:3,slot}]});
 const w={mode:'synthetic-only',cash:100,floor:50,parts:[p],projects:[make('low','am',0,500),make('essential','am',3,1),make('other','pm',0,50)]};
 const r=field(w,'GRAVITY');
 ok(r.selection.map(x=>x.project).sort().join(',')==='essential,other','essential priority and shared slots');
 ok(r.optimal&&r.totals.cost===20,'exact and budget');
 ok(field({...w,parts:[{...p,consent:false}]},'GRAVITY').status==='HOLD','owner refusal');
 ok(field({...w,parts:[{...p,tested:false}]},'GRAVITY').status==='HOLD','unverified refused');
 ok(field({...w,parts:[{...p,quality:2}]},'GRAVITY').attractors.length===2,'missing typed demand');
 ok(field({...w,cash:50},'GRAVITY').status==='HOLD','reserve floor');
 ok(r.authority==='none'&&!r.realSettlement,'no authority');
 const rows=[];
 for(const stress of ['ordinary','scarcity','refusal','unverified','congestion'])for(let seed=50000;seed<50064;seed++){const w=fixture(seed,stress);for(const policy of ['FIRST','GREEDY','GRAVITY']){const a=field(w,policy);rows.push({seed,stress,policy,count:a.selection.length,...a.totals,truncated:a.truncated,missing:a.missing.length,attractors:a.attractors.length,shared:a.selection.flatMap(x=>x.items).length-new Set(a.selection.flatMap(x=>x.items.map(y=>y.part))).size})}}
 const summary=['FIRST','GREEDY','GRAVITY'].map(policy=>{const a=rows.filter(x=>x.policy===policy),o={policy,runs:a.length};for(const k of ['count','priority','benefit','cost','missing','attractors','shared'])o[k]=a.reduce((s,x)=>s+x[k],0);o.truncated=a.filter(x=>x.truncated).length;return o});
 const gravity=rows.filter(x=>x.policy==='GRAVITY'),greedy=rows.filter(x=>x.policy==='GREEDY');
 ok(gravity.every((x,i)=>x.priority>greedy[i].priority||x.priority===greedy[i].priority&&(x.benefit>greedy[i].benefit||x.benefit===greedy[i].benefit&&x.cost<=greedy[i].cost)),'incumbent dominance');
 ok(rows.length===960,'matched cases');ok(summary[2].shared>0,'shared capacity exercised');
 return {checks,worlds:320,executions:rows.length,summary,rows,example:r};
}
export {field,fixture,verify};
