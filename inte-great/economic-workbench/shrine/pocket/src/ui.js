(function(){
'use strict';
const root=JSON.parse(document.getElementById('shrine-root').textContent);
const hash=async s=>{if(!globalThis.crypto?.subtle){if(typeof AndroidHome!=='undefined'&&AndroidHome.hashLibrarian){let h=AndroidHome.hashLibrarian(s);if(/^[0-9a-f]{64}$/.test(h))return h;}throw Error('This browser lacks local SHA-256; use the Node kit or a secure browser context.');}return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('')};
const P=pocket({root,compile:compilePossibilities,hash});
const host=document.querySelector('#shrine-app'),embedded=document.getElementById('shrine-seed');
let seed=JSON.parse(embedded.textContent),msg='',busy=false;
const el=(t,a={},...cs)=>{let n=document.createElement(t);for(let [k,v] of Object.entries(a)){if(k==='class')n.className=v;else if(k==='click')n.onclick=v;else if(k==='change')n.onchange=v;else n.setAttribute(k,v)}for(let c of cs.flat())if(c!=null)n.append(c instanceof Node?c:document.createTextNode(String(c)));return n};
const p=(s,c='')=>el('p',{class:c},s),btn=(s,f)=>el('button',{click:()=>run(f)},s);
const download=(name,content,type)=>{if(typeof AndroidHome!=='undefined'){if(type==='text/html'&&AndroidHome.exportShrine){AndroidHome.exportShrine(name,content);return;}if(type==='application/json'&&AndroidHome.exportNamed){AndroidHome.exportNamed(name,content);return;}}let u=URL.createObjectURL(new Blob([content],{type})),a=el('a',{href:u,download:name});a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
async function run(f){if(busy)return;busy=true;try{await f()}catch(e){msg='REFUSED: '+e.message}finally{busy=false;render()}}
function htmlSeed(s){ // Clone only the standalone template; the multiverse page itself is never copied.
 let page=document.getElementById('shrine-carrier-template');
 if(page){return page.textContent.replace(/(<script id="shrine-seed" type="application\/json">)[\s\S]*?(<\/script>)/,(_,a,b)=>a+JSON.stringify(s).replaceAll('<','\\u003c')+b)}
 let clone=document.documentElement.cloneNode(true);clone.querySelector('#shrine-app').replaceChildren();clone.querySelector('#shrine-seed').textContent=JSON.stringify(s).replaceAll('<','\\u003c');return '<!doctype html>\n'+clone.outerHTML;
}
function render(){
 let last=seed.chain.at(-1),material=last?.material||'timber';host.replaceChildren();
 let select=el('select',{},...MATERIALS.filter(x=>x!==material).map(x=>el('option',{value:x},x)));
 let target=el('select',{},...PLATFORMS.map(x=>el('option',{value:x},x)));
 let plan=P.plan(material);
 if(typeof AndroidHome!=='undefined')host.append(el('a',{href:'home.html',style:'color:#efc983'},'← Return to Dawn'));
 host.append(el('header',{class:'shrine-hero'},p('FIRST FRUIT 005 · THE PARTY OF THE REAL','shrine-mini'),el('h1',{},'The Pocket Shrine'),p('Boss: the disappearance of the original machine.'),el('strong',{},'GENERATION '+seed.chain.length+' · '+material.toUpperCase()),p('Native plan replay · '+plan.result.goalCount+' proposed goals · 0 physical outputs')));
 host.append(el('section',{class:'shrine-card'},el('h2',{},'1 · Wake and cultivate'),p('Root verified against the original frozen digest and exact GRAFT plan. Choose a hypothetical material substitution; no actual stock is added.'),p('Material'),select,p('Recipient platform'),target,btn('Grow descendant',async()=>{seed=await P.descend(seed,select.value,target.value);msg='New descendant cultivated and replay-verified on this device.'}),p(msg,'shrine-notice')));
 host.append(el('section',{class:'shrine-card'},el('h2',{},'2 · Send the living seed'),p('The portable HTML contains its own planner, root and entire bounded lineage. The JSON contains just the data. Recipient can reopen and grow again offline.'),btn('Download descendant HTML',async()=>{await P.validate(seed);download('POCKET-SHRINE-G'+seed.chain.length+'.html',htmlSeed(seed),'text/html')}),btn('Download lineage JSON',async()=>{await P.validate(seed);download('POCKET-SHRINE-G'+seed.chain.length+'.json',JSON.stringify(seed,null,2),'application/json')}),p('Receive a lineage JSON'),typeof AndroidHome!=='undefined'&&AndroidHome.importBook?btn('Choose lineage JSON',()=>AndroidHome.importBook()):null,el('input',{type:'file',accept:'.json,application/json',change:e=>run(async()=>{let f=e.target.files?.[0];if(!f)return;if(f.size>100000)throw Error('Oversize seed');let r=JSON.parse(await f.text());await P.validate(r);seed=r;msg='Independent reconstruction passed. Inheritance is local.'})})));
 host.append(el('section',{class:'shrine-card'},el('h2',{},'3 · The witness'),p('Care and bench goals remain protected. These are computational proposals, not goods, money or permission.'),...plan.proposal.steps.map(s=>p(s.recipeId+' · '+s.state,'shrine-mini')),p('Root '+ROOT,'shrine-mini'),...seed.chain.map(x=>p('G'+x.generation+' '+x.material+' → '+x.target+' · '+x.id.slice(0,23)+'…','shrine-mini')),p('The browser pins and replays the root, but does not re-verify the original Git checkout or Jubilochain signatures. The included native Node/Git verifier performs those gates. Device labels are requested targets, not proof that a physical machine ran. No network or game progress claimed.','shrine-mini')));
}
window.acceptNativeImport=raw=>run(async()=>{if(typeof raw!=='string'||raw.length>100000)throw Error('Oversize seed');let s=JSON.parse(raw);await P.validate(s);seed=s;msg='Native file received and independently reconstructed.'});
P.validate(seed).then(()=>{msg='Root and lineage reconstructed.';render()}).catch(e=>host.replaceChildren(p('SHRINE REFUSED: '+e.message)));
})();
