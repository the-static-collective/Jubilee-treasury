'use strict';
// Human projection of the same native tools used by CLI and MCP.
(async()=>{
 const el=id=>document.getElementById(id),root=el('evolution'),status=el('labStatus'),out=el('labOutput');
 let token,base=null,draft=null,last=null,busy=false;
 const make=(tag,t,p)=>{const n=document.createElement(tag);if(t!==null)n.textContent=t;if(p)p.append(n);return n;};
 async function api(name,args={}){
  const r=await fetch('/invoke',{method:'POST',headers:{'Content-Type':'application/json','X-Workbench-Token':token},body:JSON.stringify({name,args})});
  const j=await r.json();if(!r.ok)throw Error(j.error||'Request refused');return j;
 }
 const copy=x=>JSON.parse(JSON.stringify(x));
 const read=r=>{if(r.status!=='COMPUTED')throw Error(r.status+': '+r.error);return r.result;};
 const field=(p,label,obj,key,type='text')=>{const l=make('label',label,p),n=make('input',null,l);n.type=type;n.value=obj[key]??'';if(type==='number'){n.min='1';n.max='10000';n.step='1';}n.addEventListener('input',()=>{obj[key]=type==='number'?Number(n.value):n.value;});return n;};
 const button=(p,label,fn)=>{const b=make('button',label,p);b.type='button';b.onclick=fn;return b;};
 function quantity(p,o){field(p,'Resource',o,'resource');field(p,'Unit',o,'unit');field(p,'Quantity',o,'quantity','number');}
 function item(p,title,remove){const d=make('details',null,p);d.open=true;make('summary',title,d);button(d,'Remove',remove);return d;}
 function group(title,p){const d=make('section',null,p);d.className='panel';make('h3',title,d);return d;}
 function render(){
  const p=el('recipeFields');p.replaceChildren();
  if(!draft){make('p','Load the original native production fixture to begin.',p);return;}
  const town=draft.towns[0];
  const inv=group('Resource lots',p);
  draft.inventory.forEach((v,i)=>{const d=item(inv,v.id||'New resource',()=>{draft.inventory.splice(i,1);render();});field(d,'Lot ID',v,'id');field(d,'Town',v,'town');field(d,'Owner',v,'owner');quantity(d,v);});
  button(inv,'Add resource lot',()=>{draft.inventory.push({id:'lot-'+crypto.randomUUID().slice(0,8),town,owner:'fictional-owner',resource:'material',unit:'piece',quantity:1});render();});
  const recipes=group('Production recipes',p);
  draft.recipes.forEach((v,i)=>{const d=item(recipes,v.id||'New recipe',()=>{draft.recipes.splice(i,1);render();});field(d,'Recipe ID',v,'id');field(d,'Town',v,'town');field(d,'Steward',v,'steward');field(d,'Independent reviewer',v,'reviewer');
   for(const key of ['inputs','outputs']){make('h4',key,d);v[key].forEach((o,j)=>{const q=make('div',null,d);q.className='card';quantity(q,o);button(q,'Remove '+key.slice(0,-1),()=>{v[key].splice(j,1);render();});});button(d,'Add '+key.slice(0,-1),()=>{v[key].push({resource:'material',unit:'piece',quantity:1});render();});}
  });
  button(recipes,'Add recipe',()=>{draft.recipes.push({id:'recipe-'+crypto.randomUUID().slice(0,8),town,steward:'fictional-maker',reviewer:'fictional-reviewer',inputs:[{resource:'material',unit:'piece',quantity:1}],outputs:[{resource:'product',unit:'piece',quantity:1}]});render();});
  const goals=group('Productive goals',p);
  draft.goals.forEach((v,i)=>{const d=item(goals,v.id||'New goal',()=>{draft.goals.splice(i,1);render();});field(d,'Goal ID',v,'id');field(d,'Town',v,'town');field(d,'Requester',v,'requester');field(d,'Priority (1–10)',v,'priority','number');quantity(d,v.requirements[0]);});
  button(goals,'Add goal',()=>{draft.goals.push({id:'goal-'+crypto.randomUUID().slice(0,8),town,requester:'fictional-recipient',priority:1,requirements:[{resource:'product',unit:'piece',quantity:1}]});render();});
 }
 function show(r){last=r;out.textContent=JSON.stringify(r,null,2);status.textContent=r.status+' · '+(r.error||r.receiptId||'');const cards=el('labCards');cards.replaceChildren();
  const summary=(title,lines)=>{const c=make('article',null,cards);c.className='card';make('h3',title,c);for(const l of lines)make('p',l,c);};
  const v=r.result;if(!v)return;
  if(v.variants)for(const a of v.variants)summary(a.id,[a.result.goalCount+' proposed goals',a.result.steps+' proposed steps','Unmet: '+a.result.unmet.join(', ')]);
  if(v.capabilityCandidates)for(const a of v.capabilityCandidates)summary(a.id,[a.question,a.status,'Output: '+a.desiredOutput.quantity+' '+a.desiredOutput.unit+' '+a.desiredOutput.resource]);
  if(v.result)summary('Plan',[v.result.goalCount+' proposed goals',v.result.steps+' proposed steps']);
 }
 function task(id,fn){el(id).onclick=async()=>{if(busy)return;busy=true;try{await fn();}catch(e){status.textContent=e.message;}finally{busy=false;}};}
 const need=()=>{if(!draft)throw Error('Load a fixture first');return copy(draft);};
 token=(await fetch('/session').then(r=>r.json())).token;
 task('labLoad',async()=>{base=read(await api('production_fixture'));draft=copy(base);render();status.textContent='Native fixture loaded. Edit a separate variant.';});
 task('labReset',()=>{if(!base)throw Error('Load a fixture first');draft=copy(base);render();status.textContent='Variant reset.';});
 task('labPlan',async()=>show(await api('production_plan',{fixture:need()})));
 task('labCompare',async()=>show(await api('production_compare',{variants:[{id:'original',fixture:base},{id:'variant',fixture:need()}]})));
 task('labHarvest',async()=>show(await api('production_harvest',{fixture:need()})));
 task('labSave',async()=>{const value={steps:[{id:'harvest',tool:'production_harvest',args:{fixture:need()}}]};const r=await api('workspace_save',{kind:'scenario',title:el('labTitle').value||'Production variant',value});status.textContent='Saved '+r.id;});
 task('labSaveReceipt',async()=>{if(!last)throw Error('No result');const r=await api('workspace_save',{kind:'receipt',title:el('labTitle').value||'Economic research receipt',value:last});status.textContent='Saved '+r.id;});
 render();
})().catch(e=>{document.getElementById('labStatus').textContent=e.message;});
