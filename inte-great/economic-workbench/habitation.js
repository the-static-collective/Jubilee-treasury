'use strict';
(async()=>{
 const el=id=>document.getElementById(id);
 const status=el('homeStatus');
 const session=await fetch('/session').then(r=>r.json());
 const api=async(name,args={})=>{const r=await fetch('/invoke',{method:'POST',headers:{'Content-Type':'application/json','X-Workbench-Token':session.token},body:JSON.stringify({name,args})});const j=await r.json();if(!r.ok)throw Error(j.error||'Request failed');return j;};
 let current=null,plan=null;
 const text=(tag,value,parent)=>{const n=document.createElement(tag);n.textContent=value;if(parent)parent.append(n);return n;};
 const option=(select,value,label)=>{const n=text('option',label,select);n.value=value;};
 const uid=()=>crypto.randomUUID();
 const action=(id,fn)=>el(id).addEventListener('click',async()=>{const b=el(id);b.disabled=true;try{await fn();}catch(e){status.textContent=e.message;}finally{b.disabled=id==='homeStep'?!plan||!plan.choices.length:false;}});
 const clearPlan=()=>{plan=null;el('homeChoices').replaceChildren();el('homePlan').textContent='';el('homeStep').disabled=true;};
 async function refresh(){const r=await api('home_list');const s=el('homeHeads');s.replaceChildren();for(const h of r.heads)option(s,h.recordId,h.participant+' / '+h.settlement+' / '+h.recordId.slice(7,17));if(current)s.value=current;}
 async function load(id){const r=await api('home_read',{recordId:id});current=r.recordId;clearPlan();const h=r.home;el('homeIdentity').textContent=h.participant+' / '+h.settlement+' / '+h.role;el('homeRevision').textContent=current;const cards=el('homeCards');cards.replaceChildren();const ps=el('homeProject');ps.replaceChildren();for(const [k,rows] of Object.entries(h.state)){const card=text('div','',cards);card.className='panel';text('h3',k+' ('+rows.length+')',card);for(const row of rows){text('p',k==='resources'?row.label+' — '+row.quantity+' '+row.unit+' (declared)':row.label||row.recordId||row.id,card);if(row.recordId)text('code',row.recordId,card);if(k==='projects')option(ps,row.id,row.label+' / '+row.status);}}status.textContent='Home recovered. '+r.ancestry.length+' revisions.';await refresh();}
 action('homeRefresh',refresh);
 action('homeOpen',async()=>{const r=await api('home_open',{participant:el('homeParticipant').value,settlement:el('homeSettlement').value,role:el('homeRole').value});await load(r.id);});
 action('homeLoad',()=>load(el('homeHeads').value));
 async function change(kind,entry){if(!current)throw Error('Open a home first');const r=await api('home_update',{recordId:current,events:[{id:uid(),kind,op:'put',entry:{id:uid(),...entry}}]});await load(r.id);}
 action('homeAddProject',()=>change('project',{label:el('projectLabel').value,goal:el('projectGoal').value,status:'active'}));
 action('homeAddResource',()=>change('resource',{label:el('resourceLabel').value,quantity:Number(el('resourceQuantity').value),unit:el('resourceUnit').value,source:'participant declaration'}));
 action('homeAttach',()=>change('asset',{recordId:el('homeAsset').value.trim()}));
 const atlas=await api('ecology_atlas');const goals=el('homeGoal');for(const t of atlas.types)option(goals,t,t);
 const types=()=>el('homeTypes').value.split(',').map(s=>s.trim()).filter(Boolean);
 action('homeNavigate',async()=>{if(!current)throw Error('Open a home first');clearPlan();const r=await api('home_navigate',{recordId:current,goal:goals.value,additionalTypes:types()});el('homePlan').textContent=JSON.stringify(r,null,2);});
 action('homePrepare',async()=>{if(!current)throw Error('Open a home first');clearPlan();plan=await api('agency_prepare',{recordId:current,projectId:el('homeProject').value,goal:goals.value,additionalTypes:types()});el('homePlan').textContent=JSON.stringify(plan,null,2);for(const c of plan.choices)option(el('homeChoices'),c.id,c.tool);el('homeStep').disabled=!plan.choices.length;});
 action('homeStep',async()=>{if(!plan)throw Error('Prepare an offered step');if(!el('homeConfirm').checked)throw Error('Confirm this local research operation');const r=await api('agency_step',{plan,edgeId:el('homeChoices').value,args:JSON.parse(el('homeArgs').value),confirm:true});el('homeConfirm').checked=false;await load(r.descendantHome);el('homePlan').textContent=JSON.stringify(r,null,2);});
 await refresh();
})().catch(e=>{document.getElementById('homeStatus').textContent=e.message;});
