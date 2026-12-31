import {test} from 'node:test';import assert from 'node:assert/strict';import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {call,workflow,verify,examples} from './engine.mjs';import {workspace} from './workspace.mjs';import {toolList} from './api.mjs';import {spawnSync} from 'node:child_process';
test('catalog unique tools',()=>assert.equal(new Set(toolList().map(x=>x.name)).size,43));
test('native concord pipeline',async()=>{const r=await workflow(examples.concord);assert.equal(r.status,'COMPUTED');assert.equal(r.steps.length,2);assert.ok(verify(r));assert.ok(r.steps.every(s=>verify(s.receipt)));});
test('refusal and tamper',async()=>{const r=await call('concord_fixture',{unknown:true});assert.equal(r.status,'REFUSED');assert.ok(verify(r));assert.equal(verify({...r,status:'COMPUTED'}),false);});
test('workflow refuses forward reference',async()=>{const r=await workflow({steps:[{id:'a',tool:'concord_plan',args:{fixture:{$ref:'b'}}}]});assert.equal(r.status,'REFUSED');});
test('workspace round trip and corruption',async()=>{const dir=mkdtempSync(join(tmpdir(),'econ-'));try{const w=workspace(dir);const r=await call('concord_fixture');const s=w.save('receipt',r,'fixture');assert.deepEqual(w.read(s.id),s);assert.equal(w.save('receipt',r,'fixture').id,s.id);assert.equal(w.list().length,1);assert.throws(()=>w.read('../bad'));writeFileSync(join(dir,s.id.slice(7)+'.json'),'{}');assert.throws(()=>w.read(s.id));}finally{rmSync(dir,{recursive:true,force:true});}});
test('stdio MCP negotiation and call',()=>{const msgs=[{jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1'}}},{jsonrpc:'2.0',method:'notifications/initialized'},{jsonrpc:'2.0',id:2,method:'tools/list'},{jsonrpc:'2.0',id:3,method:'tools/call',params:{name:'concord_fixture',arguments:{}}}];const r=spawnSync(process.execPath,[new URL('./mcp.mjs',import.meta.url).pathname],{input:msgs.map(x=>JSON.stringify(x)).join('\n')+'\n',encoding:'utf8',timeout:30000});assert.equal(r.status,0,r.stderr);const rows=r.stdout.trim().split('\n').map(JSON.parse);assert.equal(rows.length,3);assert.equal(rows[1].result.tools.length,43);assert.equal(rows[2].result.isError,false);});
test('native donor production',async()=>{const r=await workflow(examples.production);assert.equal(r.status,process.env.ECON_GRAFT?'COMPUTED':'UNAVAILABLE');});
test('native donor craft',async()=>{const r=await workflow(examples.craft);assert.equal(r.status,process.env.ECON_WEBZ?'COMPUTED':'UNAVAILABLE');if(process.env.ECON_WEBZ)assert.equal(r.steps[1].receipt.result.valid,true);});

test('comparison and harvest native donor or explicit unavailable',async()=>{const f=await call('production_fixture');if(!process.env.ECON_GRAFT){assert.equal(f.status,'UNAVAILABLE');return;}assert.equal(f.status,'COMPUTED');const h=await call('production_harvest',{fixture:f.result});assert.equal(h.status,'COMPUTED');assert.equal(h.result.actualInventoryAdded,0);assert.equal(h.result.actualCapabilitiesAdmitted,0);assert.ok(h.result.capabilityCandidates.every(c=>c.status==='HOLD'));const c=await call('production_compare',{variants:[{id:'a',fixture:f.result},{id:'b',fixture:f.result}]});assert.equal(c.status,'COMPUTED');assert.equal(c.result.deltas[0].proposedGoalCountDelta,0);assert.equal(c.result.alternativesNotAdditive,true);assert.equal((await call('production_shadow',{compiled:{}})).status,'REFUSED');});

test('native nursery and inheritance',async()=>{
 const n=await call('nursery_rehearse');assert.equal(n.status,process.env.ECON_NURSERY?'COMPUTED':'UNAVAILABLE',n.error);
 if(process.env.ECON_NURSERY){assert.equal(n.result.returned.conditionalRoutes,1);assert.equal(n.result.corruptionControl.conditionalRoutes,0);}
 const r=await workflow(examples.inheritance);const enabled=process.env.ECON_STATIC_OS&&process.env.ECON_ENABLE_FABRICATION==='1';
 assert.equal(r.status,enabled?'COMPUTED':'UNAVAILABLE',JSON.stringify(r.steps.map(s=>({id:s.id,error:s.receipt.error}))));
 if(enabled){const parent=r.steps[0].receipt.result,child=r.steps[2].receipt.result;assert.equal(child.tissueOrigin,'VERIFIED_INHERITED_BYTES');assert.equal(child.parentCarrierId,r.steps[1].receipt.result.carrierId);
 const bad=structuredClone(parent);bad.files.tool.base64='AAAA';assert.equal((await call('carrier_inspect',{carrier:bad})).status,'REFUSED');
 const {plant,readAsset,listAssets,descendAsset}=await import('./nursery.mjs');const dir=mkdtempSync(join(tmpdir(),'nursery-'));
 try{const store=workspace(dir);const p=await plant({receipt:r.steps[0].receipt,kind:'instrument'},store);assert.equal((await listAssets({},store)).entries.length,1);assert.equal((await readAsset(p.recordId,store)).asset.assetId,p.asset.assetId);const descendant=await descendAsset({recordId:p.recordId,program:child.request.program,examples:child.request.examples},store);assert.equal(descendant.status,'COMPUTED',descendant.error);assert.equal(descendant.result.parentCarrierId,child.parentCarrierId);}finally{rmSync(dir,{recursive:true,force:true});}
 if(process.env.ECON_NURSERY){const c=await call('nursery_cycle');assert.equal(c.status,'COMPUTED',c.error);}
 }
});

test('Carpollination: separate workspaces, discovery, independent reception, replay and corruption',async()=>{
 if(!process.env.ECON_STATIC_OS||process.env.ECON_ENABLE_FABRICATION!=='1')return;
 const {plant,readAsset,descendAsset}=await import('./nursery.mjs');
 const {offer,discover,exportAssets,receive}=await import('./carpollination.mjs');
 const {createHash}=await import('node:crypto');const {canonical}=await import('./engine.mjs');
 const a=mkdtempSync(join(tmpdir(),'pollination-a-')),b=mkdtempSync(join(tmpdir(),'pollination-b-'));
 try{
 const wa=workspace(a),wb=workspace(b);
 const source=await call('carpstem_build',{program:{schema:'carpstem.program/v1',inputs:['int','int'],tokens:['arg0','arg1','add']},examples:[{values:[2,3],expected:5},{values:[-2,3],expected:1}]});assert.equal(source.status,'COMPUTED',source.error);
 const p=await plant({receipt:source,kind:'instrument'},wa);
 const ad=await offer({settlement:'Waseca',recordIds:[p.recordId]},wa);
 assert.equal(ad.entries.length,1);assert.equal(Object.hasOwn(ad.entries[0],'receipt'),false);
 const found=await discover({offer:ad,needs:[{id:'sum',kind:'instrument',query:'add'}]},wb);assert.equal(found.matches.length,1);
 const packet=await exportAssets({offer:ad,recordIds:[p.recordId],destination:'Mirage'},wa);
 await assert.rejects(()=>receive({packet,settlement:'Wrong'},wb));assert.equal(wb.list().length,0);
 const corrupt=structuredClone(packet);corrupt.entries[0].asset.description='forged';
 const {packetId,...body}=corrupt;corrupt.packetId='sha256:'+createHash('sha256').update(canonical(body)).digest('hex');
 await assert.rejects(()=>receive({packet:corrupt,settlement:'Mirage'},wb));assert.equal(wb.list().length,0);
 const result=await receive({packet,settlement:'Mirage'},wb);assert.equal(result.receipt.imported.length,1);assert.equal(result.receipt.importedExecutableRun,false);
 const again=await receive({packet,settlement:'Mirage'},wb);assert.equal(again.recordId,result.recordId);
 const received=await readAsset(result.receipt.imported[0].recordId,wb);assert.equal(received.asset.assetId,p.asset.assetId);
 const child=await descendAsset({recordId:received.recordId,program:{schema:'carpstem.program/v1',inputs:['int','int'],tokens:['arg0','arg1','min']},examples:[{values:[2,3],expected:2},{values:[-2,3],expected:-2}]},wb);
 assert.equal(child.status,'COMPUTED',child.error);assert.equal(child.result.tissueOrigin,'VERIFIED_INHERITED_BYTES');
 assert.equal((await discover({offer:ad,needs:[{id:'sum',kind:'instrument',query:'add'}]},wb)).matches.length,0);
 }finally{rmSync(a,{recursive:true,force:true});rmSync(b,{recursive:true,force:true});}
});

test('GGC six dimensions, stable cuts, same-scope comparison and no fabricated access',async()=>{
 if(!process.env.ECON_GRAFT)return;
 const {observe,compare,stress}=await import('./ggc.mjs');
 const fixture=(await call('production_fixture')).result;
 const dir=mkdtempSync(join(tmpdir(),'ggc-'));
 try{
 const store=workspace(dir);
 const a=await observe({settlement:'Waseca',fixture},store);
 const b=await observe({settlement:'Waseca',fixture},store);
 assert.equal(a.cutId,b.cutId);assert.equal(Object.keys(a.dimensions).length,6);
 assert.equal(a.dimensions.realizedAccess.realDeliveries,null);
 assert.equal(a.dimensions.resilience.coldRecovery,null);
 assert.equal(a.actualCurrencyIssued,0);
 assert.equal(compare({before:a,after:b}).changes.proposedGoals.gained.length,0);
 const other=await observe({settlement:'Mirage',fixture},store);
 assert.throws(()=>compare({before:a,after:other}));
 assert.throws(()=>compare({before:a,after:{...b,settlement:'tampered'}}));
 if(process.env.ECON_STATIC_OS&&process.env.ECON_ENABLE_FABRICATION==='1'){
 const {plant}=await import('./nursery.mjs');
 const r=await call('carpstem_build',{program:{schema:'carpstem.program/v1',inputs:['int','int'],tokens:['arg0','arg1','add']},examples:[{values:[2,3],expected:5},{values:[-2,3],expected:1}]});
 assert.equal(r.status,'COMPUTED',r.error);
 const asset=await plant({receipt:r,kind:'instrument'},store);
 const c=await observe({settlement:'Waseca',fixture},store);
 assert.equal(compare({before:a,after:c}).changes.heldPrograms.gained.length,1);
 const loss=await stress({settlement:'Waseca',fixture,exclude:[asset.asset.assetId]},store);
 assert.equal(loss.comparison.changes.heldPrograms.lost.length,1);
 assert.equal(loss.after.dimensions.resilience.coldRecovery,null);
 }
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('CARPCOIN native adapters and species boundaries',async()=>{
 const r=await call('species_catalog');assert.equal(r.status,'COMPUTED',r.error);assert.equal(r.result.species.length,14);
 const p=await call('puddle_plan',{amountCents:200,sources:[{id:'a',balanceCents:120,canTenderHere:true},{id:'b',balanceCents:80,canTenderHere:true}],merchant:{allowsSplitTender:true}});assert.equal(p.status,'COMPUTED',p.error);assert.equal(p.result.status,'split');assert.equal(p.result.actualPaymentMade,false);
 const h=await call('hum_preview',{previousMask:1,qualifiedTodayMs:4800000,currentSingle:true});assert.equal(h.status,'COMPUTED',h.error);assert.equal(h.result.newAwards,3);assert.equal(h.result.price,2);
 const penny=await call('penny_rehearse');assert.equal(penny.status,process.env.ECON_PENNY?'COMPUTED':'UNAVAILABLE',penny.error);if(process.env.ECON_PENNY){assert.equal(penny.result.stages.work.pending,100);assert.equal(penny.result.stages.audited.active,93);assert.equal(penny.result.stages.audited.bookCoins,93);}
 const crossing=await call('species_crossing',{legs:[{id:'a',species:'HUM',quantity:1,unit:'local-HUM',sourceRef:'a',from:'A',to:'B'},{id:'b',species:'MATTER',quantity:1,unit:'bundle',sourceRef:'b',from:'B',to:'A'}]});assert.equal(crossing.status,'REFUSED');
});
test('NuCARP: separate corpus, finite access, transfer, use, expiry and refusals',async()=>{
 const {replay,fixture}=await import('./nucarp.mjs');const s=fixture(),r=replay(s);
 assert.equal(r.corpusCents,1000);assert.equal(r.projectSpentCents,200);assert.equal(r.projectRemainingCents,100);assert.equal(r.offers[0].issued,5);assert.equal(r.offers[0].outstanding,4);assert.equal(r.offers[0].used,1);assert.equal(r.actualCurrencyIssued,0);
 assert.deepEqual(replay(s),r);
 const over=structuredClone(s);over.events[2].creatorUnits=6;assert.throws(()=>replay(over));
 const spend=structuredClone(s);spend.events[0].costCents=301;assert.throws(()=>replay(spend));
 const dup=structuredClone(s);dup.events.push({...dup.events[1],id:'duplicate',offer:'another'});assert.throws(()=>replay(dup));
 const bad=structuredClone(s);bad.events[3].quantity=3;assert.throws(()=>replay(bad));
 const close=structuredClone(s);close.events.push({id:'close',type:'CLOSE',offer:'print-session',acknowledgedExpiry:true});const c=replay(close);assert.equal(c.offers[0].expired,4);assert.equal(c.offers[0].outstanding,0);
 const api=await import('./api.mjs');assert.deepEqual(await api.dispatch('nucarp_replay',s),r);
});
