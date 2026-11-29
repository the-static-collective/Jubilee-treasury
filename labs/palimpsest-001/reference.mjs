// PALIMPSEST-001 reference specimen; no I/O, no dependencies, no private records.
// Run: node labs/palimpsest-001/reference.mjs
// This proves a small deterministic in-memory contract, not actual upstream integration,
// source-byte custody, OCR, audio capture, cryptographic integrity, or production access control.
function specimen(){
 const original={collection:"Fictional Milltown Archive",items:[
 {id:"m1",kind:"manuscript",access:"public",title:"Minutes",edition:1,source:"fixture:m1",text:"Meeting [May?] 4",date:null,readings:["May","Mary"]},
 {id:"m2",kind:"manuscript",access:"public",title:"Minutes",edition:2,source:"fixture:m2",text:"Meeting May 4",date:"1901-05-04",readings:[]},
 {id:"p1",kind:"photo-metadata-placeholder",access:"public",title:"Mill photograph",edition:1,source:"fixture:p1",text:"Photographer unknown",date:null,readings:[]},
 {id:"a1",kind:"audio-transcript-placeholder",access:"public",title:"Oral history",edition:1,source:"fixture:a1",text:"Mill opened in spring",date:null,readings:[]},
 {id:"r1",kind:"ledger",access:"restricted",title:"Restricted ledger",edition:1,source:"fixture:r1",text:"SYNTHETIC PRIVATE TOKEN",date:null,readings:[]},
 {id:"g1",kind:"missing-page-marker",access:"public",title:"Minutes page missing",edition:1,source:"fixture:g1",text:null,date:null,readings:[]}
 ],relations:[{from:"m2",to:"m1",kind:"revision-of",certainty:"declared"},{from:"p1",to:"m1",kind:"possibly-related",certainty:"unresolved"},{from:"g1",to:"m1",kind:"missing-from",certainty:"declared"},{from:"r1",to:"m1",kind:"references",certainty:"declared"}]};
 const copy=x=>JSON.parse(JSON.stringify(x));
 const exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function migrate(s){
  const ids=new Set(s.items.map(x=>x.id));
  if(ids.size!==s.items.length||s.items.some(x=>!["public","restricted"].includes(x.access)||!x.source)||s.relations.some(r=>!ids.has(r.from)||!ids.has(r.to))) throw Error("invalid source");
  return {collection:s.collection,records:Object.fromEntries(s.items.map(x=>[x.id,copy(x)])),edges:copy(s.relations)};
 }
 function restore(t){return {collection:t.collection,items:Object.values(t.records).map(copy),relations:copy(t.edges)}}
 function publicView(t){const items=Object.values(t.records).filter(x=>x.access==="public").map(copy),ids=new Set(items.map(x=>x.id));return {items,relations:t.edges.filter(x=>ids.has(x.from)&&ids.has(x.to)).map(copy)}}
 function queries(s){return {editions:s.items.filter(x=>x.title==="Minutes").map(x=>[x.id,x.edition]),unknownDates:s.items.filter(x=>x.date===null).map(x=>x.id),ambiguous:s.items.filter(x=>x.readings.length>1).map(x=>[x.id,x.readings]),missing:s.items.filter(x=>x.kind==="missing-page-marker").map(x=>x.id),relations:s.relations.map(x=>[x.from,x.to,x.kind,x.certainty])}}
 function assess(s,t){const restored=restore(t),pub=publicView(t);return {complete:exact(s.items.map(x=>x.id),restored.items.map(x=>x.id)),exactRoundTrip:exact(s,restored),queryParity:exact(queries(s),queries(restored)),publicBoundary:!pub.items.some(x=>x.access!=="public")&&pub.relations.every(r=>pub.items.some(x=>x.id===r.from)&&pub.items.some(x=>x.id===r.to))&&!JSON.stringify(pub).includes("SYNTHETIC PRIVATE TOKEN"),provenance:restored.items.every(x=>x.source===s.items.find(y=>y.id===x.id)?.source)}}
 const target=migrate(original),baseline=assess(original,target),broken=copy(target);broken.edges.pop();broken.records.m1.readings=["May"];const damaged=assess(original,broken);
 const altered=copy(target);altered.records.r1.access="public";const leaked=assess(original,altered);
 const duplicate=copy(original);duplicate.items.push(copy(duplicate.items[0]));let duplicateRejected=false;try{migrate(duplicate)}catch{duplicateRejected=true}
 const badEdge=copy(original);badEdge.relations.push({from:"absent",to:"m1",kind:"references",certainty:"declared"});let danglingRejected=false;try{migrate(badEdge)}catch{danglingRejected=true}
 const tests={...baseline,lossDetected:!damaged.queryParity&&!damaged.exactRoundTrip,leakDetected:!leaked.publicBoundary,duplicateRejected,danglingRejected};
 if(Object.values(tests).some(x=>x!==true))throw Error("PALIMPSEST failure: "+JSON.stringify(tests));
 return {scope:"synthetic in-memory metadata/reference specimen only",items:original.items.length,relations:original.relations.length,tests};
}
console.log(JSON.stringify(specimen(), null, 2));
