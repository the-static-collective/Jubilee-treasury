import {test} from 'node:test';import assert from 'node:assert/strict';import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {call,workflow,verify,examples} from './engine.mjs';import {workspace} from './workspace.mjs';import {toolList} from './api.mjs';import {spawnSync} from 'node:child_process';
test('catalog unique tools',()=>assert.equal(new Set(toolList().map(x=>x.name)).size,toolList().length));
test('native concord pipeline',async()=>{const r=await workflow(examples.concord);assert.equal(r.status,'COMPUTED');assert.equal(r.steps.length,2);assert.ok(verify(r));assert.ok(r.steps.every(s=>verify(s.receipt)));});
test('refusal and tamper',async()=>{const r=await call('concord_fixture',{unknown:true});assert.equal(r.status,'REFUSED');assert.ok(verify(r));assert.equal(verify({...r,status:'COMPUTED'}),false);});
test('workflow refuses forward reference',async()=>{const r=await workflow({steps:[{id:'a',tool:'concord_plan',args:{fixture:{$ref:'b'}}}]});assert.equal(r.status,'REFUSED');});
test('workspace round trip and corruption',async()=>{const dir=mkdtempSync(join(tmpdir(),'econ-'));try{const w=workspace(dir);const r=await call('concord_fixture');const s=w.save('receipt',r,'fixture');assert.deepEqual(w.read(s.id),s);assert.equal(w.save('receipt',r,'fixture').id,s.id);assert.equal(w.list().length,1);assert.throws(()=>w.read('../bad'));writeFileSync(join(dir,s.id.slice(7)+'.json'),'{}');assert.throws(()=>w.read(s.id));}finally{rmSync(dir,{recursive:true,force:true});}});
test('stdio MCP negotiation and call',()=>{const msgs=[{jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1'}}},{jsonrpc:'2.0',method:'notifications/initialized'},{jsonrpc:'2.0',id:2,method:'tools/list'},{jsonrpc:'2.0',id:3,method:'tools/call',params:{name:'concord_fixture',arguments:{}}}];const r=spawnSync(process.execPath,[new URL('./mcp.mjs',import.meta.url).pathname],{input:msgs.map(x=>JSON.stringify(x)).join('\n')+'\n',encoding:'utf8',timeout:30000});assert.equal(r.status,0,r.stderr);const rows=r.stdout.trim().split('\n').map(JSON.parse);assert.equal(rows.length,3);assert.deepEqual(rows[1].result.tools,toolList());assert.equal(rows[2].result.isError,false);});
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

test('segregated reserve: conservation, unique intake, shortage freeze and isolated fabrication',async()=>{
 const {reserveReplay}=await import('./photosynthesis.mjs');
 const events=[{id:'in',type:'INTAKE',externalReceipt:'sha256:'+'a'.repeat(64),amountCents:1600,corpusCents:1000,backingCents:300,projectCents:300},{id:'lock',type:'ENCUMBER',claim:'claim-a',amountCents:200},{id:'build',type:'FABRICATE',project:'tool',amountCents:200,creator:'maker',sponsor:'sponsor'}];
 const a=reserveReplay({events});assert.equal(a.corpusCents,1000);assert.equal(a.projectRemainingCents,100);assert.equal(a.uncommittedBackingCents,100);
 const short=[...events,{id:'loss',type:'LOSS',amountCents:150,reviewer:'reviewer'}];const b=reserveReplay({events:short});assert.equal(b.backingFrozen,true);assert.equal(b.shortfallCents,50);assert.equal(b.liabilitiesCents,200);
 assert.throws(()=>reserveReplay({events:[...short,{id:'redeem',type:'REDEEM',claim:'claim-a',amountCents:1,holderAccepts:true,stewardAccepts:true}]}));
 assert.throws(()=>reserveReplay({events:[...events,{...events[0],id:'duplicate'}]}));
 assert.throws(()=>reserveReplay({events:[...events,{id:'over',type:'FABRICATE',project:'extra',amountCents:101,creator:'maker',sponsor:'sponsor'}]}));
 const recovered=reserveReplay({events:[...short,{id:'new',type:'INTAKE',externalReceipt:'sha256:'+'b'.repeat(64),amountCents:50,corpusCents:0,backingCents:50,projectCents:0},{id:'redeem',type:'REDEEM',claim:'claim-a',amountCents:10,holderAccepts:true,stewardAccepts:true}]});
 assert.equal(recovered.backingFrozen,false);assert.equal(recovered.backingCents,190);assert.equal(recovered.liabilitiesCents,190);assert.equal(recovered.corpusCents,1000);assert.equal(recovered.actualFundsMoved,0);
 const api=await import('./api.mjs');assert.deepEqual(await api.dispatch('reserve_replay',{events}),a);
});
test('photosynthesis: fresh native GRAFT artifact to bounded access and local response bytes',async()=>{
 if(!process.env.ECON_NURSERY)return;
 const {plant}=await import('./nursery.mjs');const {fixture,photosynthesis}=await import('./photosynthesis.mjs');
 const dir=mkdtempSync(join(tmpdir(),'photo-'));
 try{const store=workspace(dir);const r=await call('nursery_rehearse');assert.equal(r.status,'COMPUTED',r.error);const p=await plant({receipt:r,kind:'artifact'},store);
 const spec=fixture(p.recordId),out=await photosynthesis(spec,store);
 assert.equal(out.reserve.corpusCents,1000);assert.equal(out.reserve.backingCents,300);assert.equal(out.reserve.projectRemainingCents,100);
 assert.equal(out.nucarp.offers[0].outstanding,4);assert.equal(out.nucarp.offers[0].used,1);assert.equal(out.manifestations[0].nativeArtifactRebuilt,true);assert.equal(out.deliveries[0].html,r.result.packet.html);assert.equal(out.actualCurrencyIssued,0);
 const dup=structuredClone(spec);dup.reserveEvents.push({id:'extra',type:'FABRICATE',project:'copy',amountCents:50,creator:'maker',sponsor:'sponsor'});dup.offerings.push({...dup.offerings[0],project:'copy',offer:'copy-access'});await assert.rejects(()=>photosynthesis(dup,store),/twice/);
 const over=structuredClone(spec);over.offerings[0].creatorUnits=20;await assert.rejects(()=>photosynthesis(over,store));
 const fake=structuredClone(spec);fake.activity.push({id:'bad',type:'MANIFEST'});await assert.rejects(()=>photosynthesis(fake,store));
 const env=process.env.ECON_WORKSPACE;process.env.ECON_WORKSPACE=dir;try{const api=await import('./api.mjs');assert.deepEqual(await api.dispatch('photosynthesis_fixture',{recordId:p.recordId}),spec);const apiOut=await api.dispatch('photosynthesis_replay',spec);assert.equal(apiOut.deliveries[0].html,out.deliveries[0].html);}finally{if(env===undefined)delete process.env.ECON_WORKSPACE;else process.env.ECON_WORKSPACE=env;}
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('ecology routes respect conjunction and unresolved owner gates',async()=>{
 const {atlas,routes}=await import('./ecology.mjs');
 const t=toolList(),a=atlas(t);assert.equal(a.transformations.length,23);
 assert.ok(a.transformations.filter(x=>x.tool).every(x=>x.state==='REGISTERED_RESEARCH_TOOL'));
 const r=routes({available:['held-artifact','transform-sequence'],goal:'descendant-artifact',maxDepth:1},t);
 assert.equal(r.routes[0].steps[0].tool,'metabolism_run');assert.equal(r.actualExecution,false);
 assert.equal(routes({available:['held-artifact'],goal:'descendant-artifact',maxDepth:1},t).routes.length,0);
 assert.equal(routes({available:['editorial-hold','authenticated-rights','editorial-approval'],goal:'public-edition'},t).routes.length,0);
});
test('habitation: cold replay, divergent revisions, explicit agency and refusal',async()=>{
 const {openHome,readHome,updateHome,listHomes,navigateHome}=await import('./home.mjs');
 const {prepare,takeStep}=await import('./agency.mjs');
 const dir=mkdtempSync(join(tmpdir(),'habitation-'));
 try{
 const store=workspace(dir),h=openHome({participant:'Lumi-fixture',settlement:'Mirage-fixture',role:'ai'},store);
 const event={id:'project-event',kind:'project',op:'put',entry:{id:'p',label:'Workshop',goal:'Inspect agreements',status:'active'}};
 const a=await updateHome({recordId:h.id,events:[event]},store);
 const b=await updateHome({recordId:h.id,events:[{id:'resource-event',kind:'resource',op:'put',entry:{id:'wood',label:'Wood',quantity:3,unit:'bundle',source:'fictional declaration'}}]},store);
 assert.equal(listHomes(workspace(dir)).heads.length,2);
 assert.equal(readHome(a.id,workspace(dir)).home.state.projects[0].id,'p');
 assert.equal(readHome(b.id,store).home.state.resources[0].quantity,3);
 await assert.rejects(()=>updateHome({recordId:a.id,events:[event]},store),/Duplicate/);
 const plan=await prepare({recordId:a.id,projectId:'p',goal:'agreement-candidates',additionalTypes:['offer-cards'],maxDepth:1},toolList(),store);
 assert.equal(plan.choices[0].tool,'concord_plan');
 await assert.rejects(()=>takeStep({plan,edgeId:'agreement',args:{},confirm:false},toolList(),store));
 await assert.rejects(()=>takeStep({plan:{...plan,projectGoal:'changed'},edgeId:'agreement',args:{},confirm:true},toolList(),store));
 const r=await takeStep({plan,edgeId:'agreement',args:{},confirm:true},toolList(),store);
 assert.equal(r.receipt.status,'COMPUTED',r.receipt.error);
 const returned=readHome(r.descendantHome,workspace(dir));
 assert.equal(returned.home.state.harvests[0].recordId,r.receiptRecordId);
 assert.equal(returned.home.state.projects[0].status,'active');
 assert.equal(listHomes(store).heads.length,2);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('metabolism: real descendant bytes and source lineage',async()=>{
 if(!process.env.ECON_NURSERY)return;
 const {plant}=await import('./nursery.mjs');const {metabolize,extractCaptions}=await import('./metabolism.mjs');
 const dir=mkdtempSync(join(tmpdir(),'metabolism-'));
 try{const store=workspace(dir),r=await call('nursery_rehearse');assert.equal(r.status,'COMPUTED',r.error);
 const p=await plant({receipt:r,kind:'artifact'},store);
 const m=await metabolize({recordId:p.recordId,steps:['reverse','annotate']},store);
 assert.equal(m.editions.length,2);assert.equal(m.editions[1].parentArtifact,m.editions[0].artifactId);
 assert.deepEqual(m.editions[0].inputCaptions,extractCaptions(r.result.packet.html));
 assert.deepEqual(m.editions[1].inputCaptions,m.editions[0].outputCaptions);
 assert.equal(m.originalConsumed,false);assert.equal(m.actualCurrencyIssued,0);
 assert.deepEqual(await metabolize({recordId:p.recordId,steps:['reverse','annotate']},store),m);
 await assert.rejects(()=>metabolize({recordId:p.recordId,steps:['execute']},store));
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('OOZE: shared grammar, local differentiation, protected floors and cold replay',async()=>{
 if(!process.env.ECON_GRAFT)return;
 const {fixtures,explore,compare,preserve,reenter}=await import('./ooze.mjs');
 const pair=fixtures(),result=await compare(pair);
 assert.ok(result.onlyLeft.includes('repair-story/slot'));
 assert.ok(result.onlyRight.includes('listening-map/slot'));
 assert.equal(result.left.actualStockCreated,0);
 assert.equal(result.left.protectedGoalsNotMetAtBaseline.length,0);
 const blocked=structuredClone(pair.left);blocked.protectedLots[0].quantity=2;
 const loss=await explore(blocked);
 assert.equal(loss.probes.find(p=>p.output.resource==='repair-story').status,'HOLD_UNREACHABLE');
 const noHeat=structuredClone(pair.left);noHeat.fixture.inventory=noHeat.fixture.inventory.filter(l=>l.resource!=='heat');
 assert.ok((await explore(noHeat)).probes.every(p=>p.status==='HOLD_PROTECTED_GOAL'));
 const dir=mkdtempSync(join(tmpdir(),'ooze-'));
 try{const store=workspace(dir);await assert.rejects(()=>preserve({spec:pair.left,confirm:false},store));
 const saved=await preserve({spec:pair.left,confirm:true},store);
 const fresh=await reenter({recordId:saved.id},workspace(dir));
 assert.equal(fresh.field.fieldId,result.left.fieldId);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('OOZE 002: source-span interpretation and independent host rotation',async()=>{
 const {fixtures,intake,rotation}=await import('./ooze-language.mjs');
 const f=fixtures(),l=f.language;
 assert.equal(l.factsVerified,false);
 assert.throws(()=>intake({text:l.text,sourceRef:l.sourceRef,readings:[{...l.readings[0],quote:'invented'}]}));
 const r=rotation(f.rotation);assert.equal(r.coveredDays,5);assert.deepEqual(r.uncoveredDays,['Fri','Sun']);assert.equal(r.actualBookings,0);
 const v=structuredClone(f.rotation);v.hosts[4].status='fixture-consented';assert.equal(rotation(v).coveredDays,6);
 const overlap={days:['Mon','Tue'],hosts:[{id:'A',available:['Mon','Tue'],protected:[],status:'fixture-consented',accessible:true,capacity:1,offerings:[]},{id:'B',available:['Mon'],protected:[],status:'fixture-consented',accessible:true,capacity:1,offerings:[]}]};
 assert.equal(rotation(overlap).coveredDays,2);
});
test('OOZE 002: new hypothesis control, no stock injection',async()=>{
 if(!process.env.ECON_GRAFT)return;
 const {fixtures,trial}=await import('./ooze-language.mjs');const {compare}=await import('./ooze.mjs');
 const f=fixtures(),r=await compare({left:f.west,right:f.east});
 assert.ok(r.onlyLeft.includes('skill-session/slot'));assert.ok(r.onlyRight.includes('public-table/slot'));
 const a=await trial(f.trial);assert.equal(a.verdict,'SUPPORTS_BOUNDED_REACHABILITY');assert.ok(a.gained.includes('open-method/slot'));assert.equal(a.actualRecipeAdmitted,false);
 assert.deepEqual(a.variant.fixture.inventory,f.west.fixture.inventory);
 const b=structuredClone(f.trial);b.spec.fixture.inventory=b.spec.fixture.inventory.filter(x=>x.resource!=='paper');assert.equal((await trial(b)).verdict,'HOLD_OR_REFUSED');
});


// FIRST FRUIT 001: one synthetic bench proposal through existing instruments.
// No physical fabrication, measured stock, financial activity, or admission.
test('FIRST FRUIT 001: corpus remains untouched and backing shortage stays visible',async()=>{
 const {reserveReplay}=await import('./photosynthesis.mjs');
 const input={events:[
 {id:'intake',type:'INTAKE',externalReceipt:'sha256:'+'1'.repeat(64),amountCents:110000,corpusCents:80000,backingCents:20000,projectCents:10000},
 {id:'commit',type:'ENCUMBER',claim:'fixture-claim',amountCents:12000},
 {id:'plan',type:'FABRICATE',project:'bench-method',amountCents:2000,creator:'maker',sponsor:'sponsor'}
 ]};
 const r=reserveReplay(input);
 assert.equal(r.corpusCents,80000);assert.equal(r.projectRemainingCents,8000);
 assert.equal(r.uncommittedBackingCents,8000);assert.equal(r.actualFundsMoved,0);
 assert.throws(()=>reserveReplay({events:[...input.events,{id:'overspend',type:'FABRICATE',project:'extra',amountCents:8001,creator:'maker',sponsor:'sponsor'}]}));
 const loss=[...input.events,{id:'loss',type:'LOSS',amountCents:10000,reviewer:'reviewer'}];
 const l=reserveReplay({events:loss});
 assert.equal(l.shortfallCents,2000);assert.equal(l.backingFrozen,true);assert.equal(l.corpusCents,80000);
 assert.throws(()=>reserveReplay({events:[...loss,{id:'redeem',type:'REDEEM',claim:'fixture-claim',amountCents:1,holderAccepts:true,stewardAccepts:true}]}));
 console.log('FIRST_FRUIT_RESERVE '+JSON.stringify({scenarioId:r.scenarioId,corpusCents:r.corpusCents,projectRemainingCents:r.projectRemainingCents,lossShortfallCents:l.shortfallCents,actualFundsMoved:0}));
});

test('FIRST FRUIT 001: native bench hypothesis to independent held recipe inheritance',{skip:!process.env.ECON_GRAFT},async()=>{
 const {intake,trial}=await import('./ooze-language.mjs');
 const {plant,readAsset}=await import('./nursery.mjs');
 const {offer,discover,exportAssets,receive}=await import('./carpollination.mjs');
 const {replay}=await import('./nucarp.mjs');
 const {reserveReplay}=await import('./photosynthesis.mjs');
 const {canonical}=await import('./engine.mjs');
 const {createHash}=await import('node:crypto');
 const quote='One thing through everything.';
 const language=intake({text:quote,sourceRef:'conversation:2027-01-01:first-fruit-approval',readings:[{id:'bench',start:0,end:quote.length,quote,kind:'proposal',interpretation:'Carry one garden bench proposal through native planning, preservation and independent reception.',question:'Can a bench recipe become reachable without consuming protected stock or displacing existing care?',falsifier:'Missing timber, displaced care, or failed independent receipt verification.'}]});
 const place='Waseca-fixture';
 const io=(resource,unit,quantity=1)=>({resource,unit,quantity});
 const care={id:'care',town:place,inputs:[io('heat','slot'),io('shelter','slot')],outputs:[io('safe-room','slot')],steward:'care-maker',reviewer:'care-reviewer'};
 const recipe={id:'first-bench',town:place,inputs:[io('timber','lot'),io('tool-access','slot'),io('work-time','slot')],outputs:[io('garden-bench','piece')],steward:'bench-maker',reviewer:'bench-reviewer'};
 const stocks=[io('heat','slot'),io('shelter','slot'),io('timber','lot',2),io('tool-access','slot'),io('work-time','slot')];
 const spec={place,conditions:[{id:'scope',statement:'Invented resources, not actual Waseca inventory or a construction drawing.',sourceRef:language.cutId}],fixture:{label:'SYNTHETIC_ONLY',towns:[place],inventory:stocks.map(v=>({id:'lot-'+v.resource,town:place,owner:'fixture-'+v.resource,...v})),recipes:[care],goals:[{id:'existing-care',town:place,requester:'existing-participant',priority:10,requirements:[io('safe-room','slot')]}]},protectedLots:[{lotId:'lot-timber',quantity:1,reason:'Existing protected material floor'}],protectedGoals:['existing-care'],hypotheses:[{recipeId:'care',sourceRef:language.cutId,question:'Preserve existing care?',falsifier:'Care cannot be served'}]};
 const input={spec,language,readingId:'bench',recipe,hypothesis:{recipeId:recipe.id,sourceRef:language.cutId,question:'Does the proposed recipe unlock a bench?',falsifier:'Missing material or displacement'}};
 const result=await trial(input);
 assert.equal(result.verdict,'SUPPORTS_BOUNDED_REACHABILITY');
 assert.ok(result.gained.includes('garden-bench/piece'));assert.deepEqual(result.lost,[]);
 assert.deepEqual(result.variant.fixture.inventory,spec.fixture.inventory);
 const missing=structuredClone(input);missing.spec.fixture.inventory.find(x=>x.id==='lot-timber').quantity=1;
 assert.equal((await trial(missing)).verdict,'HOLD_OR_REFUSED');
 const fixture=structuredClone(result.variant.fixture);
 // Apply the same protected floor before a separate explicit goal plan.
 fixture.inventory=fixture.inventory.map(x=>({...x,quantity:x.quantity-(spec.protectedLots.find(p=>p.lotId===x.id)?.quantity??0)})).filter(x=>x.quantity>0);
 fixture.goals.push({id:'bench-goal',town:place,requester:'fixture-neighbor',priority:1,requirements:[io('garden-bench','piece')]});
 const plan=await call('production_plan',{fixture,maxDepth:6,maxNodes:20000});
 assert.equal(plan.status,'COMPUTED',plan.error);
 assert.ok(plan.result.result.goalIds.includes('bench-goal'));assert.ok(plan.result.result.goalIds.includes('existing-care'));
 assert.ok(verify(plan));
 const dirA=mkdtempSync(join(tmpdir(),'first-fruit-a-')),dirB=mkdtempSync(join(tmpdir(),'first-fruit-b-'));
 try{
 const a=workspace(dirA),b=workspace(dirB);
 const planted=await plant({receipt:plan,kind:'recipe',selection:recipe.id},a);
 const advertised=await offer({settlement:'Waseca-fixture',recordIds:[planted.recordId]},a);
 const discovery=await discover({offer:advertised,needs:[{id:'bench',kind:'recipe',query:'garden-bench'}]},b);
 assert.equal(discovery.matches.length,1);
 const packet=await exportAssets({offer:advertised,recordIds:[planted.recordId],destination:'Mirage-fixture'},a);
 await assert.rejects(()=>receive({packet,settlement:'Wrong'},b));
 const corrupt=structuredClone(packet);corrupt.entries[0].asset.description='forged';
 const {packetId,...body}=corrupt;corrupt.packetId='sha256:'+createHash('sha256').update(canonical(body)).digest('hex');
 await assert.rejects(()=>receive({packet:corrupt,settlement:'Mirage-fixture'},b));assert.equal(b.list().length,0);
 const received=await receive({packet,settlement:'Mirage-fixture'},b);
 const cold=workspace(dirB);
 const inherited=await readAsset(received.receipt.imported[0].recordId,cold);
 assert.equal(inherited.asset.assetId,planted.asset.assetId);
 assert.equal((await receive({packet,settlement:'Mirage-fixture'},cold)).recordId,received.recordId);
 // A separate modeled offer of access to the held digital recipe, NOT a physical bench.
 // A hash and fictional reviewer cannot establish real admission or entitlement.
 const reserve=reserveReplay({events:[{id:'intake',type:'INTAKE',externalReceipt:'sha256:'+'2'.repeat(64),amountCents:110000,corpusCents:80000,backingCents:20000,projectCents:10000},{id:'design',type:'FABRICATE',project:'bench-method',amountCents:2000,creator:'maker',sponsor:'sponsor'}]});
 const scenario={season:'first-fruit-001',corpusCents:reserve.corpusCents,projectBudgetCents:10000,events:[
 {id:'design',type:'FABRICATE',project:'bench-method',costCents:2000,creator:'maker',sponsor:'sponsor'},
 {id:'manifest',type:'MANIFEST',project:'bench-method',offer:'recipe-access',capacityKey:'bench-recipe-access',evidenceRef:inherited.asset.assetId,resource:'bench-method',unit:'access-slot',quantity:2,provider:'fixture-workshop',reviewer:'fixture-reviewer'},
 {id:'spawn',type:'SPAWN',offer:'recipe-access',creatorUnits:1,sponsorUnits:1},
 {id:'give',type:'CIRCULATE',offer:'recipe-access',from:'sponsor',to:'neighbor',quantity:1,senderAccepts:true,recipientAccepts:true},
 {id:'use',type:'USE',offer:'recipe-access',holder:'neighbor',quantity:1,providerAccepts:true,holderAccepts:true}]};
 const access=replay(scenario);assert.equal(access.corpusCents,reserve.corpusCents);assert.equal(access.projectRemainingCents,reserve.projectRemainingCents);
 assert.equal(access.offers[0].outstanding,1);assert.equal(access.actualCurrencyIssued,0);assert.equal(access.actualPhysicalOutput,0);
 const over=structuredClone(scenario);over.events[2].creatorUnits=2;assert.throws(()=>replay(over));

 // FIRST FRUIT 002: witness this exact computed recipe and reception using
 // unmodified, blob-pinned Jubilochain source. No live network or real operators.
 const {execFileSync}=await import('node:child_process');
 const {readFileSync,mkdirSync}=await import('node:fs');
 const {pathToFileURL}=await import('node:url');
 const jubiloCommit='c95d99f8165f05010ebb2b1a9219570f87090167';
 const jubiloPath='experiments/jubilochain-001/jubilochain.mjs';
 const jubiloBlob='78146f282c98db1825a7ec675eefb606e7ef7418';
 const nativeBytes=execFileSync('git',['show',jubiloCommit+':'+jubiloPath]);
 assert.equal(execFileSync('git',['hash-object','--stdin'],{input:nativeBytes,encoding:'utf8'}).trim(),jubiloBlob);
 const nativeFile=join(dirA,'jubilochain-native.mjs');
 writeFileSync(nativeFile,nativeBytes);
 const J=await import(pathToFileURL(nativeFile).href);
 const h=x=>createHash('sha256').update(canonical(x)).digest('hex');
 const bare=x=>{assert.match(x,/^sha256:[a-f0-9]{64}$/);return x.slice(7);};
 const subject=bare(inherited.asset.assetId);
 assert.equal(subject,'80839b005a1df3f70d6f084525f1a196fe293352435595b7cd40a61e1fd28ecc');
 const nodes=Array.from({length:5},()=>J.identity());
 const genesis=J.genesis(nodes),network=h(genesis);
 const born=J.event(nodes[0],network,'RECOVER',subject,bare(plan.receiptId),'reported');
 const first=J.block(genesis,[],[born]);
 const votes=nodes.slice(0,4).map((n,i)=>J.vote(genesis,[],first,n,join(dirA,'vote-'+i)));
 const chain=[{block:first,votes}];
 assert.equal(J.validateChain(genesis,chain),true);
 assert.throws(()=>J.validateChain(genesis,[{block:first,votes:votes.slice(0,3)}]),/quorum/);
 const conflict=J.block(genesis,[],[J.event(nodes[1],network,'RECOVER',subject,'0'.repeat(64),'reported')]);
 assert.throws(()=>J.vote(genesis,[],conflict,nodes[0],join(dirA,'vote-0')),/double vote/);
 const traveled=J.event(nodes[1],network,'PROPAGATE',subject,bare(received.receipt.packetId),'reported');
 const next=J.block(genesis,chain,[traveled]);
 const nextVotes=nodes.slice(1).map((n,i)=>J.vote(genesis,chain,next,n,join(dirA,'vote-'+(i+1))));
 const bundle={genesis,chain:[...chain,{block:next,votes:nextVotes}]};
 assert.equal(J.validateChain(genesis,bundle.chain),true);
 assert.throws(()=>J.restore(bundle,'0'.repeat(64)),/untrusted genesis/);
 const bad=structuredClone(bundle);bad.chain[1].block.events[0].body.evidence='0'.repeat(64);
 assert.throws(()=>J.restore(bad,network));
 const publicDir=join(dirA,'public');mkdirSync(publicDir);
 for(let i=0;i<5;i++) {
  const garden=join(publicDir,'garden-'+i);
  J.publish(bundle,network,garden,'garden-'+i+'.example');
  assert.deepEqual(J.restore(JSON.parse(readFileSync(join(garden,'seed.json'),'utf8')),network),bundle);
 }
 const lineage={schema:'jubilee.first-fruit.receipt/v1',mode:'SYNTHETIC_RESEARCH',authority:'none',disposition:'HOLD',source:{workbenchParent:'8a18a2be0d2eec8facda4aa413b23f518fa1d817',jubiloCommit,jubiloBlob},trustedGenesisHash:network,recipeAssetId:inherited.asset.assetId,planReceiptId:plan.receiptId,transfer:packet,reception:received.receipt,checkpoint:bundle,actualPhysicalOutput:0,actualCurrencyIssued:0,actualFundsMoved:0};
 const bytes=JSON.stringify(lineage);
 assert.ok(!bytes.includes('PRIVATE KEY'));
 writeFileSync(join(publicDir,'first-fruit-lineage.json'),bytes);
 const restored=JSON.parse(readFileSync(join(publicDir,'first-fruit-lineage.json'),'utf8'));
 const independentlyRestored=J.restore(restored.checkpoint,network);
 assert.equal(independentlyRestored.chain[0].block.events[0].body.subject,bare(restored.recipeAssetId));
 assert.equal(independentlyRestored.chain[0].block.events[0].body.evidence,bare(restored.planReceiptId));
 assert.equal(independentlyRestored.chain[1].block.events[0].body.evidence,bare(restored.reception.packetId));
 const third=workspace(join(dirB,'third-cold-workspace'));
 const thirdReception=await receive({packet:restored.transfer,settlement:'Mirage-fixture'},third);
 assert.equal(thirdReception.receipt.packetId,restored.reception.packetId);
 assert.equal((await readAsset(thirdReception.receipt.imported[0].recordId,third)).asset.assetId,restored.recipeAssetId);
 if(process.env.FIRST_FRUIT_OUTPUT){
  const {cpSync}=await import('node:fs');
  cpSync(publicDir,process.env.FIRST_FRUIT_OUTPUT,{recursive:true,errorOnExist:true,force:false});
 }
 console.log('FIRST_FRUIT_JUBILO '+JSON.stringify({recipeAssetId:restored.recipeAssetId,genesisHash:network,lineageDigest:h(lineage),heights:bundle.chain.length,signaturesPerHeight:bundle.chain.map(c=>c.votes.length),mirrors:5,founderAbsentSecond:true,thirdWorkspaceRecovered:true,authority:'none',disposition:'HOLD'}));
 console.log('FIRST_FRUIT_NATIVE '+JSON.stringify({languageId:language.cutId,trialId:result.cutId,planReceiptId:plan.receiptId,recipeAssetId:planted.asset.assetId,transferId:packet.packetId,receptionId:received.receipt.packetId,accessScenarioId:access.scenarioId,gained:result.gained,protectedGoals:spec.protectedGoals,corpusCents:reserve.corpusCents,projectRemainingCents:reserve.projectRemainingCents,actualPhysicalOutput:0,actualCurrencyIssued:0,authority:'none',disposition:'HOLD'}));
 }finally{rmSync(dirA,{recursive:true,force:true});rmSync(dirB,{recursive:true,force:true});}
});
