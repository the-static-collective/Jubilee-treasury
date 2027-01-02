// HOLON 001 synthetic only: typed compensation and composition; no legal rights or actual funds.
function replay(config,events){
 const ok=(v,m)=>{if(!v)throw Error(m)},id=x=>typeof x==='string'&&/^[a-zA-Z0-9:_-]{1,100}$/.test(x),num=x=>Number.isSafeInteger(x)&&x>=0&&x<=1000000;
 ok(config.mode==='synthetic-only'&&Array.isArray(config.people)&&config.people.length<=32&&config.people.every(id)&&new Set(config.people).size===config.people.length&&events.length<=2048,'BOUNDS');
 const people=new Set(config.people),cash=new Map(config.people.map(p=>[p,config.cash?.[p]??0]));
 ok([...cash.values()].every(num),'INVALID_CASH');
 const initialCash=[...cash.values()].reduce((a,b)=>a+b,0),nodes=new Map(),acts=new Map(),lots=new Map(),claims=new Map(),witnesses=new Map(),recipes=new Map(),obligations=new Map(),seen=new Set(),evidence=new Set(),journal=[];
 let day=0;
 const get=(m,k)=>{ok(m.has(k),'UNKNOWN_REFERENCE');return m.get(k)};
 const qty=n=>ok(num(n)&&n>0,'INVALID_QUANTITY');
 const actor=p=>ok(people.has(p),'UNKNOWN_ACTOR');
 const exact=(o,keys)=>ok(o&&Object.keys(o).sort().join(',')===keys.sort().join(','),'INVALID_FIELDS');
 const fresh=(m,k)=>ok(id(k)&&!m.has(k),'DUPLICATE_ID');
 const leafIds=(k,depth=0)=>{ok(depth<=12,'DEPTH_LIMIT');const n=get(nodes,k);return n.parts.length?n.parts.flatMap(x=>leafIds(x,depth+1)):[k]};
 const available=c=>c.remaining>0&&day<get(lots,c.lot).expiry;
 const addClaim=(key,lot,owner,n)=>{fresh(claims,key);actor(owner);qty(n);claims.set(key,{lot,owner,remaining:n});};
 const observe=(ref)=>{ok(id(ref)&&!evidence.has(ref),'DUPLICATE_EVIDENCE');evidence.add(ref)};
 const fields={node:['node','kind','parts','approvers'],agreement:['act','worker','unit','limit','workerBps','expiry','approvers','holon'],assay:['act','reviewer','evidence','quantity','success'],issue:['act'],trade:['legs','cashLegs','approvers'],use:['claim','quantity','reviewer','evidence'],recipe:['recipe','holon','license','approvers'],obligation:['obligation','debtor','creditor','unit','quantity','due','approvers'],fulfill:['obligation','claim','reviewer','evidence'],tick:['day']};
 for(const e of events){
  ok(e&&Object.hasOwn(fields,e.type),'INVALID_EVENT');exact(e,['id','type','actor',...fields[e.type]]);ok(id(e.id)&&!seen.has(e.id),'REPLAY');seen.add(e.id);actor(e.actor);
  const consent=(required,provided)=>{ok(Array.isArray(provided)&&new Set(provided).size===provided.length&&provided.every(p=>people.has(p))&&required.every(p=>provided.includes(p)),'CONSENT_REQUIRED')};
  switch(e.type){
   case 'node':{
    fresh(nodes,e.node);ok(['MATERIAL','CAPABILITY','HOLON','RECIPE'].includes(e.kind)&&Array.isArray(e.parts)&&e.parts.length<=8&&new Set(e.parts).size===e.parts.length&&(e.kind==='HOLON'?e.parts.length>0:e.parts.length===0),'INVALID_NODE');
    const leaves=e.parts.flatMap(p=>leafIds(p));ok(new Set(leaves).size===leaves.length,'DUPLICATE_CONSTITUENT');
    consent([e.actor,...e.parts.map(p=>get(nodes,p).owner)],e.approvers);nodes.set(e.node,{kind:e.kind,owner:e.actor,parts:[...e.parts]});break;
   }
   case 'agreement':{
    fresh(acts,e.act);actor(e.worker);qty(e.limit);ok(e.actor!==e.worker&&id(e.unit)&&num(e.workerBps)&&e.workerBps<=10000&&num(e.expiry)&&e.expiry>day,'INVALID_AGREEMENT');
    const h=get(nodes,e.holon);ok(h.owner===e.actor,'HOLON_OWNER_REQUIRED');consent([e.actor,e.worker],e.approvers);
    acts.set(e.act,{provider:e.actor,worker:e.worker,unit:e.unit,limit:e.limit,bps:e.workerBps,expiry:e.expiry,holon:e.holon,state:'agreed'});break;
   }
   case 'assay':{
    const a=get(acts,e.act);actor(e.reviewer);ok(a.state==='agreed'&&e.actor===a.provider&&e.reviewer!==a.provider&&e.reviewer!==a.worker&&typeof e.success==='boolean'&&num(e.quantity)&&e.quantity<=a.limit&&(e.success?e.quantity>0:e.quantity===0)&&day<a.expiry,'INVALID_ASSAY');
    observe(e.evidence);a.state=e.success?'assayed':'failed';a.quantity=e.quantity;a.evidence=e.evidence;witnesses.set(e.act,{act:e.act,worker:a.worker,reviewer:e.reviewer,evidence:e.evidence,success:e.success,financialRights:false});break;
   }
   case 'issue':{
    const a=get(acts,e.act);ok(a.state==='assayed'&&a.provider===e.actor&&day<a.expiry,'ISSUE_GATE');fresh(lots,e.act);
    lots.set(e.act,{unit:a.unit,quantity:a.quantity,used:0,expiry:a.expiry,holon:a.holon,provider:a.provider,source:a.evidence});
    const reward=Math.floor(a.quantity*a.bps/10000);
    if(reward)addClaim(e.act+':worker',e.act,a.worker,reward);
    if(a.quantity-reward)addClaim(e.act+':provider',e.act,a.provider,a.quantity-reward);
    a.state='issued';break;
   }
   case 'trade':{
    ok(Array.isArray(e.legs)&&e.legs.length<=12&&Array.isArray(e.cashLegs)&&e.cashLegs.length<=12&&e.legs.length+e.cashLegs.length>0,'INVALID_TRADE');
    const required=[e.actor],totals=new Map(),cashDebit=new Map(),keys=new Set();
    for(const l of e.legs){exact(l,['claim','to','quantity','newClaim']);const c=get(claims,l.claim);actor(l.to);qty(l.quantity);ok(available(c)&&c.owner!==l.to,'CLAIM_UNAVAILABLE');fresh(claims,l.newClaim);ok(!keys.has(l.newClaim),'DUPLICATE_NEW_CLAIM');keys.add(l.newClaim);required.push(c.owner,l.to);totals.set(l.claim,(totals.get(l.claim)??0)+l.quantity);}
    for(const l of e.cashLegs){exact(l,['from','to','quantity']);actor(l.from);actor(l.to);qty(l.quantity);ok(l.from!==l.to,'SELF_TRADE');required.push(l.from,l.to);cashDebit.set(l.from,(cashDebit.get(l.from)??0)+l.quantity)}
    consent(required,e.approvers);
    for(const [k,n] of totals)ok(get(claims,k).remaining>=n,'OVERBOOKED');
    for(const [p,n] of cashDebit)ok(cash.get(p)>=n,'CASH_SHORTAGE');
    for(const l of e.legs){const c=get(claims,l.claim);c.remaining-=l.quantity;addClaim(l.newClaim,c.lot,l.to,l.quantity)}
    for(const l of e.cashLegs){cash.set(l.from,cash.get(l.from)-l.quantity);cash.set(l.to,cash.get(l.to)+l.quantity)}
    break;
   }
   case 'use':{
    const c=get(claims,e.claim),l=get(lots,c.lot);actor(e.reviewer);qty(e.quantity);ok(c.owner===e.actor&&available(c)&&c.remaining>=e.quantity&&e.reviewer!==e.actor,'USE_GATE');observe(e.evidence);c.remaining-=e.quantity;l.used+=e.quantity;break;
   }
   case 'recipe':{
    fresh(recipes,e.recipe);const h=get(nodes,e.holon);ok(h.owner===e.actor&&['review-only','fixture-reuse'].includes(e.license),'RECIPE_GATE');consent([e.actor],e.approvers);recipes.set(e.recipe,{holon:e.holon,license:e.license,financialRights:false});break;
   }
   case 'obligation':{
    fresh(obligations,e.obligation);actor(e.debtor);actor(e.creditor);qty(e.quantity);ok(e.actor===e.debtor&&e.debtor!==e.creditor&&id(e.unit)&&num(e.due)&&e.due>=day,'INVALID_OBLIGATION');consent([e.debtor,e.creditor],e.approvers);obligations.set(e.obligation,{debtor:e.debtor,creditor:e.creditor,unit:e.unit,quantity:e.quantity,due:e.due,state:'open'});break;
   }
   case 'fulfill':{
    const o=get(obligations,e.obligation),c=get(claims,e.claim),l=get(lots,c.lot);actor(e.reviewer);ok(o.state==='open'&&e.actor===o.creditor&&c.owner===o.debtor&&available(c)&&c.remaining>=o.quantity&&l.unit===o.unit&&e.reviewer!==o.debtor&&e.reviewer!==o.creditor,'FULFILL_GATE');
    observe(e.evidence);c.remaining-=o.quantity;addClaim(e.obligation+':received',c.lot,o.creditor,o.quantity);o.state='fulfilled';o.evidence=e.evidence;break;
   }
   case 'tick':ok(num(e.day)&&e.day>=day,'TIME_REVERSAL');day=e.day;break;
  }
  for(const [k,l] of lots){const remaining=[...claims.values()].filter(c=>c.lot===k).reduce((s,c)=>s+c.remaining,0);ok(remaining+l.used===l.quantity,'CAPACITY_CONSERVATION')}
  ok([...cash.values()].every(num)&&[...cash.values()].reduce((a,b)=>a+b,0)===initialCash,'CASH_CONSERVATION');
  journal.push({...e});
 }
 return {day,nodes:[...nodes],acts:[...acts],lots:[...lots],claims:[...claims],witnesses:[...witnesses],recipes:[...recipes],obligations:[...obligations].map(([k,o])=>[k,{...o,overdue:o.state==='open'&&day>o.due}]),cash:Object.fromEntries(cash),journal,authority:'none',realSettlement:false};
}
function economy(seed,stress,policy){
 const names=['a','b','c','d'],people=[...names,'steward','reviewer'],units=['food','repair','compute','energy'];
 const draw=(...args)=>{let h=2166136261;for(const c of [seed,stress,...args].join('|'))h=Math.imul(h^c.charCodeAt(0),16777619);return(h>>>0)/4294967296};
 const cash=Object.fromEntries(names.map(p=>[p,stress==='cash-short'?0:Math.floor(draw('cash',p)*3)*100]));
 const config={mode:'synthetic-only',people,cash},events=[];const add=(type,actor,fields)=>events.push({id:'e'+events.length,type,actor,...fields});
 add('node','steward',{node:'workshop',kind:'CAPABILITY',parts:[],approvers:['steward']});
 const want=names.map((p,i)=>({person:p,unit:units[(i+(seed%3+1))%4]}));
 for(let i=0;i<4;i++){
  const p=names[i],q=stress==='production-fail'&&draw('fail',p)<.5?0:1+Math.floor(draw('output',p)*2);
  add('agreement','steward',{act:'act'+i,worker:p,unit:units[i],limit:2,workerBps:10000,expiry:10,approvers:['steward',p],holon:'workshop'});
  add('assay','steward',{act:'act'+i,reviewer:'reviewer',evidence:'proof'+i,quantity:q,success:q>0});if(q)add('issue','steward',{act:'act'+i});
 }
 const base=events.length;let state=replay(config,events),fulfilled=new Set(),swaps=0,cashTrades=0;
 const consent=p=>stress!=='refusal'||draw('consent',p)>.35;
 const ownerClaim=(p,unit)=>state.claims.find(([_,c])=>c.owner===p&&c.remaining>0&&state.lots.find(([id])=>id===c.lot)[1].unit===unit);
 const use=(p,key)=>{add('use',p,{claim:key,quantity:1,reviewer:'reviewer',evidence:'used-'+p});fulfilled.add(p);state=replay(config,events)};
 if(policy!=='CASH'){
  // A finite cycle of wants. Each participant supplies one actual issued unit;
  // all legs pass one atomic budget/consent gate. No exchange rate imposed.
  const visited=new Set();
  for(const start of names){if(visited.has(start))continue;let p=start,cycle=[];
   while(!visited.has(p)){visited.add(p);cycle.push(p);p=names[units.indexOf(want.find(w=>w.person===p).unit)]}
   if(p!==start||cycle.length<2||!cycle.every(x=>consent(x)&&ownerClaim(x,units[names.indexOf(x)])))continue;
   const legs=cycle.map(buyer=>{const seller=names[units.indexOf(want.find(w=>w.person===buyer).unit)];return {claim:ownerClaim(seller,units[names.indexOf(seller)])[0],to:buyer,quantity:1,newClaim:'swap-'+buyer}});
   add('trade',start,{legs,cashLegs:[],approvers:cycle});state=replay(config,events);for(const x of cycle)use(x,'swap-'+x);swaps++;
  }
 }
 if(policy!=='TYPED')for(const w of want){if(fulfilled.has(w.person))continue;const seller=names[units.indexOf(w.unit)],c=ownerClaim(seller,w.unit);if(!c||!consent(seller)||!consent(w.person)||state.cash[w.person]<100)continue;
  const key='purchase-'+w.person;add('trade',w.person,{legs:[{claim:c[0],to:w.person,quantity:1,newClaim:key}],cashLegs:[{from:w.person,to:seller,quantity:100}],approvers:[w.person,seller]});state=replay(config,events);use(w.person,key);cashTrades++;
 }
 return {seed,stress,policy,fulfilled:fulfilled.size,unmet:4-fulfilled.size,swaps,cashTrades,cashVolume:cashTrades*100,issued:state.lots.reduce((s,[,l])=>s+l.quantity,0),used:state.lots.reduce((s,[,l])=>s+l.used,0),events:events.length-base,authority:'none',realSettlement:false};
}
function verify(){
 let checks=0;const ok=(v,m)=>{if(!v)throw Error(m);checks++},reject=(f,m)=>{let r=false;try{f()}catch{r=true}ok(r,m)};
 const c={mode:'synthetic-only',people:['a','b','r'],cash:{a:200}},es=[];const add=(type,actor,fields)=>es.push({id:'e'+es.length,type,actor,...fields});
 add('node','a',{node:'coil',kind:'MATERIAL',parts:[],approvers:['a']});add('node','b',{node:'core',kind:'MATERIAL',parts:[],approvers:['b']});
 add('node','a',{node:'motor',kind:'HOLON',parts:['coil','core'],approvers:['a','b']});add('node','a',{node:'machine',kind:'HOLON',parts:['motor'],approvers:['a']});
 add('agreement','a',{act:'repair',worker:'b',unit:'machine-hour',limit:10,workerBps:6000,expiry:7,approvers:['a','b'],holon:'machine'});
 add('assay','a',{act:'repair',reviewer:'r',evidence:'inspection',quantity:10,success:true});add('issue','a',{act:'repair'});
 const base=replay(c,es);ok(base.nodes.length===4&&base.claims.find(([k])=>k==='repair:worker')[1].remaining===6,'nested fruit compensation');ok(base.witnesses[0][1].financialRights===false,'witness separate');
 const extra=(type,actor,fields)=>({id:'extra',type,actor,...fields});
 reject(()=>replay(c,[...es,extra('node','a',{node:'dup',kind:'HOLON',parts:['motor','coil'],approvers:['a']})]),'overlapping leaf');
 reject(()=>replay(c,[...es,extra('node','a',{node:'cycle',kind:'HOLON',parts:['cycle'],approvers:['a']})]),'cycle');
 reject(()=>replay(c,[...es,extra('node','a',{node:'no-consent',kind:'HOLON',parts:['core'],approvers:['a']})]),'owner refusal');
 reject(()=>replay(c,[...es,extra('issue','a',{act:'repair'})]),'duplicate issue');
 reject(()=>replay(c,es.slice(0,5).concat(extra('issue','a',{act:'repair'}))),'no assay');
 reject(()=>replay(c,es.slice(0,5).concat({...es[5],reviewer:'b'})),'self assay');
 reject(()=>replay(c,es.slice(0,5).concat({...es[5],quantity:11})),'assay bound');
 const trade=extra('trade','b',{legs:[{claim:'repair:worker',to:'a',quantity:2,newClaim:'received'}],cashLegs:[{from:'a',to:'b',quantity:100}],approvers:['a','b']});
 const t=replay(c,[...es,trade]);ok(t.cash.b===100&&t.claims.find(([k])=>k==='received')[1].remaining===2,'typed cash exchange');
 reject(()=>replay(c,[...es,{...trade,approvers:['b']}]),'bilateral consent');
 reject(()=>replay(c,[...es,{...trade,legs:[{...trade.legs[0],quantity:7}]}]),'overbook');
 reject(()=>replay(c,[...es,{...trade,cashLegs:[{from:'a',to:'b',quantity:201}]}]),'unfunded');
 const use=extra('use','b',{claim:'repair:worker',quantity:3,reviewer:'r',evidence:'use-proof'});
 ok(replay(c,[...es,use]).lots[0][1].used===3,'consumption');
 reject(()=>replay(c,[...es,{...extra('tick','a',{day:7}),id:'time'},use]),'expiry');
 const obligation=extra('obligation','b',{obligation:'o',debtor:'b',creditor:'a',unit:'machine-hour',quantity:2,due:2,approvers:['a','b']});
 const done={...extra('fulfill','a',{obligation:'o',claim:'repair:worker',reviewer:'r',evidence:'settle-proof'}),id:'done'};
 ok(replay(c,[...es,obligation,done]).obligations[0][1].state==='fulfilled','typed obligation');
 reject(()=>replay(c,[...es,{...obligation,unit:'other'},done]),'no cross-unit equivalence');
 ok(replay(c,[...es,obligation,{...extra('tick','a',{day:3}),id:'time'}]).obligations[0][1].overdue,'default exposure');
 const rows=[];for(const stress of ['ordinary','cash-short','production-fail','refusal'])for(let seed=70000;seed<70064;seed++)for(const policy of ['CASH','TYPED','COMBINED'])rows.push(economy(seed,stress,policy));
 const summary=['CASH','TYPED','COMBINED'].map(policy=>{const a=rows.filter(r=>r.policy===policy),o={policy,runs:a.length};for(const k of ['fulfilled','unmet','swaps','cashTrades','cashVolume','issued','used'])o[k]=a.reduce((s,x)=>s+x[k],0);return o});
 ok(rows.length===768,'matched runs');ok(rows.every(r=>r.fulfilled===r.used&&r.used<=r.issued),'no manufactured output');ok(summary[1].cashVolume===0,'typed no money');ok(summary[2].fulfilled>0,'combined exercised');
 return {checks,worlds:256,executions:rows.length,summary,rows,example:base};
}
export {replay,economy,verify};
