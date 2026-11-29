// SHOWROOM 001. Read-only compiler, no network or publication.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
function project(original,exp,w2,w3,review,atlas){
 const need=(ok,msg)=>{if(!ok)throw Error(msg)};
 const ids=new Set([...atlas.matchAll(/^\|\s*([A-Z]{2}\d{2})\s*\|/gm)].map(m=>m[1]));
 const veins=new Set(["W01","W02","W03","W04",...w2.routes.map(x=>x.id),...w3.routes.map(x=>x.id)]);
 const houses={DR:"Restoration & Memory",WR:"Restoration & Memory",AR:"Restoration & Memory",ME:"Studio & Broadcast",AP:"Studio & Broadcast",ST:"Studio & Broadcast",OP:"Practical Systems",EX:"Practical Systems",ED:"Learning & Investigation",CO:"Commons & Stewardship"};
 const records=[...original.families.flatMap(f=>f.services.map(s=>({...s,atlas:f.atlas,evidence:f.evidence.join(", "),modes:["exchange"]}))),...exp.offerings,...w2.offerings,...w3.offerings];
 const unique=new Set(records.map(s=>s.id));need(unique.size===records.length,"duplicate service");
 const map=new Map(review.records.map(r=>[r.id,r]));need(map.size===review.records.length&&map.size===unique.size&&review.records.every(r=>unique.has(r.id)),"review coverage");
 const internal=records.map(s=>{
 const r=map.get(s.id);need(s.atlas.every(x=>ids.has(x))&&(s.veins||[]).every(x=>veins.has(x)),"reference closure "+s.id);
 need(houses[s.id.slice(0,2)]&&["D0","D1","D2","DX"].includes(r.proximity)&&["concept","source-inspected","tested-specimen","operator-reported","field-proven","accepted-service"].includes(r.evidence)&&["HOLD","APPROVED"].includes(r.publication),"invalid review "+s.id);
 need([s.name,s.inputs,s.deliverables,s.acceptance,s.exclusions,r.next].every(v=>typeof v==="string"&&v.trim()),"missing scope "+s.id);
 return {id:s.id,house:houses[s.id.slice(0,2)],name:s.name,inputs:s.inputs,deliverables:s.deliverables,acceptance:s.acceptance,exclusions:s.exclusions,modes:s.modes,proximity:r.proximity,evidence:r.evidence,next:r.next,publication:r.publication};
 });
 const publicCards=review.records.filter(r=>r.publication==="APPROVED").map(r=>{
 const p=r.publicCard;const fields=["title","summary","inputs","deliverables","acceptance","limitations","reviewedBy","reviewedAt"];
 need(p&&Object.keys(p).length===fields.length&&fields.every(k=>typeof p[k]==="string"&&p[k].trim()),"explicit approved public copy required "+r.id);
 need(/^\d{4}-\d{2}-\d{2}$/.test(p.reviewedAt),"review date "+r.id);
 const s=internal.find(x=>x.id===r.id);
 return {id:r.id,house:s.house,title:p.title,summary:p.summary,inputs:p.inputs,deliverables:p.deliverables,acceptance:p.acceptance,limitations:p.limitations};
 });
 return {internal,publicCards};
}
function html(cards,mode){
 const internal=mode==="internal";const payload=JSON.stringify(cards).replace(/</g,"\\u003c").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029");
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Service Atlas — ${internal?"review desk":"offerings"}</title><style>
 body{font:16px/1.55 system-ui,sans-serif;max-width:1100px;margin:0 auto;padding:24px;color:#26382f;background:#f5f4ef}h1{font-size:2.4rem;line-height:1.1;margin-bottom:8px}h2{font-size:1.2rem;margin:0}header{border-bottom:2px solid #b4c2b8;margin-bottom:20px;padding-bottom:16px}label{display:block;font-weight:600}input,select{font:inherit;max-width:100%;padding:8px;border:1px solid #87978a;border-radius:6px;background:white;color:#26382f}.filters{display:flex;flex-wrap:wrap;gap:12px;align-items:end;margin-bottom:12px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:12px}article{background:white;border:1px solid #d4d9d3;border-radius:9px;padding:16px}small{color:#46594c}dt{font-weight:bold;margin-top:8px}dd{margin:0}summary{cursor:pointer;font-weight:600}button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #42694c;outline-offset:2px}footer{margin-top:30px;border-top:1px solid #aaa;padding-top:10px}
 </style><header><small>STATIC COLLECTIVE / OFFERING LIBRARY</small><h1>Service Atlas</h1><p>${internal?"Internal review preview. Candidate scopes, not offers or delivery guarantees. All cards remain held unless individually approved.":"Explore bounded service scopes. Terms, access and acceptance are agreed before work."}</p></header><main><div class="filters"><div><label for="q">Search services</label><input id="q" type="search" placeholder="e.g. WordPress, archive"></div><div><label for="house">House</label><select id="house"><option value="">All houses</option></select></div>${internal?'<div><label for="distance">Delivery proximity</label><select id="distance"><option value="">All</option><option>D0</option><option>D1</option><option>D2</option><option>DX</option></select></div>':""}</div><p id="count" role="status"></p><div id="cards" class="cards"></div></main><footer>${internal?"D0 existing usable artifact · D1 bounded adaptation · D2 experiment and packaging · DX unresolved dependencies. Not delivery estimates.":"No automatic ordering, payment or data collection."}</footer><script type="application/json" id="data">${payload}</script><script>
 const data=JSON.parse(document.getElementById("data").textContent),q=document.getElementById("q"),house=document.getElementById("house"),distance=document.getElementById("distance"),cards=document.getElementById("cards"),count=document.getElementById("count");
 const el=(tag,text)=>{const x=document.createElement(tag);x.textContent=text;return x};
 for(const h of [...new Set(data.map(s=>s.house))].sort()){const opt=el("option",h);opt.value=h;house.append(opt)}
 function render(){cards.replaceChildren();const term=q.value.toLowerCase().trim();const list=data.filter(s=>(!house.value||s.house===house.value)&&(!distance||!distance.value||s.proximity===distance.value)&&(!term||JSON.stringify(s).toLowerCase().includes(term)));count.textContent=list.length+" / "+data.length+" services";if(!list.length)cards.append(el("p","No matching services."));for(const s of list){const a=document.createElement("article");a.append(el("small",s.id+" · "+s.house),el("h2",s.name||s.title));if(s.summary)a.append(el("p",s.summary));if(s.proximity)a.append(el("p",s.proximity+" · "+s.evidence+" · "+s.publication));const dl=document.createElement("dl");for(const [label,k] of [["What you receive","deliverables"],["What we need","inputs"],["Acceptance","acceptance"],["Limits","exclusions"],["Limits","limitations"],["Next review","next"]]){if(s[k])dl.append(el("dt",label),el("dd",s[k]))}a.append(dl);if(s.modes)a.append(el("small","Modes: "+s.modes.join(" / ")));cards.append(a)}}q.addEventListener("input",render);house.addEventListener("change",render);if(distance)distance.addEventListener("change",render);render();
 </script></html>`;
}
export {project,html};
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const mode=process.argv[2],out=process.argv[3];if(!['internal','public'].includes(mode)||!out)throw Error('Usage: node showroom.mjs internal|public OUTPUT.html');
 const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
 const x=project(read('catalog.json'),read('expansion-002.json'),read('wild-veins-002.json'),read('wild-veins-003.json'),read('showroom-review.json'),readFileSync(new URL('../roadmap/fourfold-field-atlas-001.md',import.meta.url),'utf8'));
 if(mode==='public'&&!x.publicCards.length)throw Error('No individually approved public cards; refusing export');
 writeFileSync(out,html(mode==='internal'?x.internal:x.publicCards,mode),{flag:'wx'});
 console.log(JSON.stringify({mode,count:mode==='internal'?x.internal.length:x.publicCards.length,output:out}));
}
