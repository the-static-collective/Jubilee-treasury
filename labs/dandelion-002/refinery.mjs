// DANDELION 002 — independent synthetic multi-contributor collection specimen.
// No source donor code, real records, network, live GIS or permissions authority.
function refinery() {
 const state=new Map(), conflicts=new Set(), receipts=[];
 const key=r=>JSON.stringify([r.contributor,r.id]);
 const valid=r=>r&&typeof r.contributor==="string"&&r.contributor&&typeof r.id==="string"&&r.id&&Number.isSafeInteger(r.rev)&&r.rev>0&&["public","restricted","withdrawn"].includes(r.visibility)&&typeof r.title==="string"&&typeof r.kind==="string"&&typeof r.source==="string"&&r.source&&(r.coords===null||Array.isArray(r.coords)&&r.coords.length===2&&Number.isFinite(r.coords[0])&&Number.isFinite(r.coords[1])&&Math.abs(r.coords[0])<=180&&Math.abs(r.coords[1])<=90);
 const canonical=r=>JSON.stringify([r.contributor,r.id,r.rev,r.visibility,r.title,r.kind,r.source,r.coords]);
 function apply(r){
  if(!valid(r))throw Error("invalid record");
  const k=key(r),old=state.get(k);let disposition;
  if(old&&r.rev<old.rev)disposition="stale";
  else if(old&&r.rev===old.rev){
   if(canonical(old)===canonical(r))disposition="duplicate";
   else {conflicts.add(k);disposition="conflict";}
  }else{
   state.set(k,JSON.parse(JSON.stringify(r)));conflicts.delete(k);disposition="accepted";
  }
  receipts.push({key:k,rev:r.rev,disposition});return disposition;
 }
 function search(q={}){
  return [...state.entries()].filter(([k,r])=>!conflicts.has(k)&&r.visibility==="public"&&(!q.contributor||q.contributor===r.contributor)&&(!q.kind||q.kind===r.kind)&&(!q.text||r.title.toLowerCase().includes(q.text.toLowerCase()))).map(([,r])=>({contributor:r.contributor,id:r.id,title:r.title,kind:r.kind,coords:r.coords===null?null:[...r.coords]})).sort((a,b)=>key(a).localeCompare(key(b)));
 }
 function snapshot(){return JSON.stringify({records:[...state.values()],conflicts:[...conflicts]})}
 function restore(s){
  const x=JSON.parse(s);
  if(!Array.isArray(x.records)||!Array.isArray(x.conflicts)||x.records.some(r=>!valid(r))||new Set(x.records.map(key)).size!==x.records.length||x.conflicts.some(k=>!x.records.some(r=>key(r)===k)))throw Error("invalid snapshot");
  state.clear();conflicts.clear();for(const r of x.records)state.set(key(r),r);for(const k of x.conflicts)conflicts.add(k);
 }
 return {apply,search,snapshot,restore,receipts};
}
function checks(){
 const f=refinery(),assert=(v,m)=>{if(!v)throw Error(m)}, row={contributor:"Museum A",id:"1",rev:1,visibility:"public",title:"Fictional mill",kind:"site",source:"fixture:a1",coords:[-94,44]};
 assert(f.apply(row)==="accepted","initial");
 assert(f.apply({...row,contributor:"Museum B",title:"Fictional book",kind:"book",coords:null})==="accepted","namespace");
 assert(f.search().length===2,"cross contributor");
 assert(f.apply(row)==="duplicate"&&f.search().length===2,"idempotency");
 assert(f.apply({...row,title:"conflicting"})==="conflict"&&f.search().length===1,"conflict quarantine");
 const saved=f.snapshot();const g=refinery();g.restore(saved);assert(JSON.stringify(g.search())===JSON.stringify(f.search()),"restore quarantine");
 assert(g.apply({...row,rev:2,visibility:"restricted",title:"SYNTHETIC RESTRICTED"})==="accepted","restricted revision");
 assert(!JSON.stringify(g.search()).includes("SYNTHETIC RESTRICTED"),"public projection");
 assert(g.apply(row)==="stale"&&g.search().length===1,"stale replay");
 assert(g.apply({...row,rev:3})==="accepted"&&g.search({contributor:"Museum A",kind:"site",text:"mill"}).length===1,"scoped search");
 assert(g.apply({...row,rev:4,visibility:"withdrawn"})==="accepted"&&g.search().length===1,"withdrawal");
 assert(g.apply({...row,rev:3})==="stale"&&g.search().length===1,"withdrawn replay");
 let rejected=false;try{g.apply({...row,rev:5,coords:[0,91]})}catch{rejected=true}assert(rejected,"coordinate bounds");
 const final=refinery();final.restore(g.snapshot());assert(final.snapshot()===g.snapshot()&&JSON.stringify(final.search())===JSON.stringify(g.search()),"round trip");
 return {checks:14,scope:"synthetic in-memory fixture",publicRecords:final.search().length,receipts:g.receipts};
}
console.log(JSON.stringify(checks(),null,2));
