'use strict';
const $=id=>document.getElementById(id);
let session,catalog,examples,current=null,scenario={steps:[]},busy=false;
const text=(tag,value,parent)=>{const e=document.createElement(tag);e.textContent=String(value);if(parent)parent.append(e);return e;};
const pretty=x=>JSON.stringify(x,null,2);
function setStatus(s){$('status').textContent=s;}
async function api(name,args={}){
 const r=await fetch('/invoke',{method:'POST',headers:{'Content-Type':'application/json','X-Workbench-Token':session.token},body:JSON.stringify({name,args})});
 const j=await r.json();if(!r.ok)throw Error(j.error||'Request refused');return j;
}
function handler(id,fn){$(id).addEventListener('click',async()=>{if(busy)return;busy=true;try{await fn();}catch(e){setStatus(e.message);}finally{busy=false;}});}
function show(r){
 current=r;$('output').textContent=pretty(r);$('outcome').textContent=r?.status||'Record loaded';$('summary').replaceChildren();
 const add=(k,v)=>{const d=text('div','',$('summary'));d.className='card';text('h3',k,d);text('p',v,d);};
 if(r?.receiptId)add('Receipt',r.receiptId);
 if(r?.error)add('Disposition',r.error);
 if(r?.steps)for(const s of r.steps)add(s.id,s.receipt.status+' / '+s.receipt.instrument);
 if(r?.result?.result?.goalCount!==undefined){add('Proposed goals',r.result.result.goalCount);add('Production steps',r.result.result.steps);}
 if(r?.result?.economicProjection)add('Craft disposition',r.result.economicProjection.valuation);
 setStatus('Result available. No automatic save or external effect.');
}
function selected(){return catalog.instruments.find(x=>x.name===$('tool').value);}
function inspect(){const t=selected();$('description').textContent=t.description;$('schema').textContent=pretty({schema:t.inputSchema,sources:t.sources,requires:t.requires});$('args').value=pretty(t.example);}
async function refresh(){const rows=await api('workspace_list');$('records').replaceChildren();for(const r of rows){const o=text('option',r.kind+' · '+r.title,$('records'));o.value=r.id;}}
function download(value){const u=URL.createObjectURL(new Blob([pretty(value)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='economic-workbench.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
async function start(){
 session=await fetch('/session').then(r=>r.json());catalog=await api('workbench_catalog');examples=await api('workbench_examples');
 for(const [id,label] of [['atlas','Atlas'],['desk','Instrument desk'],['composer','Composer'],['library','Workspace'],['results','Harvest / receipts']]){const a=text('a',label,$('nav'));a.href='#'+id;}
 for(const t of catalog.threads){const d=text('article','',$('threads'));d.className='card';text('h3',t.name,d);text('p',t.kind,d);text('p',t.state,d);if(t.source?.url){const a=text('a','Source',d);a.href=t.source.url;a.target='_blank';a.rel='noopener noreferrer';}}
 for(const t of catalog.instruments){const o=text('option',t.name,$('tool'));o.value=t.name;}
 for(const k of Object.keys(examples)){const o=text('option',k,$('exampleName'));o.value=k;}
 $('tool').addEventListener('change',inspect);inspect();$('workflow').value=pretty(examples.concord);
 handler('example',inspect);handler('invoke',async()=>{scenario={steps:[{id:'single',tool:$('tool').value,args:JSON.parse($('args').value)}]};show(await api(scenario.steps[0].tool,scenario.steps[0].args));});
 handler('loadWorkflow',()=>{$('workflow').value=pretty(examples[$('exampleName').value]);});
 handler('runWorkflow',async()=>{scenario=JSON.parse($('workflow').value);show(await api('workbench_workflow',scenario));});
 handler('saveScenario',async()=>{const value=JSON.parse($('workflow').value);await api('workspace_save',{kind:'scenario',value,title:$('title').value||'Scenario'});await refresh();setStatus('Scenario saved.');});
 handler('saveReceipt',async()=>{if(!current)throw Error('No receipt');await api('workspace_save',{kind:'receipt',value:current,title:$('title').value||'Receipt'});await refresh();setStatus('Receipt saved.');});
 handler('refresh',refresh);handler('open',async()=>{const r=await api('workspace_read',{id:$('records').value});if(r.body.kind==='scenario')$('workflow').value=pretty(r.body.value);else show(r.body.value);});
 handler('verify',async()=>{if(!current)throw Error('No receipt');const r=await api('workbench_verify',{receipt:current});setStatus(r.valid?'Hash matches; not proof of truth.':'Hash verification refused.');});
 handler('export',()=>{if(!current)throw Error('No result');download(current);});
 handler('copy',async()=>{if(!current)throw Error('No result');await navigator.clipboard.writeText(pretty(current));setStatus('Copied.');});
 $('import').addEventListener('change',async()=>{try{const f=$('import').files[0];if(!f||f.size>10*1024*1024)throw Error('File missing or oversized');const v=JSON.parse(await f.text());if(v.steps&&!v.receiptId){$('workflow').value=pretty(v);setStatus('Scenario loaded; not executed.');}else{const check=await api('workbench_verify',{receipt:v});if(!check.valid)throw Error('Receipt hash refused');show(v);}}catch(e){setStatus(e.message);}});
 try{await refresh();}catch(e){setStatus('Workspace not configured: '+e.message);return;}setStatus('Ready · synthetic research');
}
start().catch(e=>setStatus(e.message));