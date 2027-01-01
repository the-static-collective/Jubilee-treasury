// FIRST FRUIT 003 - native cross-host recipe inheritance. No physical or monetary claims.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {call,canonical,verify} from './engine.mjs';
import {workspace} from './workspace.mjs';
import {plant,readAsset} from './nursery.mjs';
import {offer,exportAssets,receive} from './carpollination.mjs';
const h=x=>createHash('sha256').update(canonical(x)).digest('hex');
const rootDigest='22de64e012d55f9fe67668ef91de88731607018cdeecbf0c2bab2f35f7d2e896';
const genesisHash='39c3741b090a95da32cc7fe61e0ce909ba12d03a2cfa35d0f21b213e3a140298';
const rootAsset='sha256:80839b005a1df3f70d6f084525f1a196fe293352435595b7cd40a61e1fd28ecc';
const jc='c95d99f8165f05010ebb2b1a9219570f87090167';
const stages=[
 {platform:'win32',site:'Mirage-fixture',destination:'Mac-fixture',recipe:'bench-windows',material:'reclaimed-timber'},
 {platform:'darwin',site:'Mac-fixture',destination:'Windows-return',recipe:'bench-mac',material:'cedar-offcuts'}
];
const [stage,input,output]=process.argv.slice(2);
assert.ok(['windows','mac','return'].includes(stage)&&input&&output);
assert.equal(process.platform,stage==='mac'?'darwin':'win32');
const root=mkdtempSync(join(tmpdir(),'wandering-seed-'));
try{
 const incoming=JSON.parse(readFileSync(input,'utf8'));
 const lineage=stage==='windows'?{root:incoming,hops:[]}:incoming;
 assert.equal(h(lineage.root),rootDigest,'Original CI lineage digest mismatch');
 assert.equal(lineage.root.recipeAssetId,rootAsset);
 assert.equal(lineage.root.trustedGenesisHash,genesisHash);
 const bytes=execFileSync('git',['show',jc+':experiments/jubilochain-001/jubilochain.mjs']);
 assert.equal(execFileSync('git',['hash-object','--stdin'],{input:bytes,encoding:'utf8'}).trim(),'78146f282c98db1825a7ec675eefb606e7ef7418');
 const jf=join(root,'jubilochain.mjs');writeFileSync(jf,bytes);
 const J=await import(pathToFileURL(jf).href);
 const certified=J.restore(lineage.root.checkpoint,genesisHash);
 assert.equal(certified.chain[0].block.events[0].body.subject,rootAsset.slice(7));
 assert.equal(certified.chain[0].block.events[0].body.evidence,lineage.root.planReceiptId.slice(7));
 assert.equal(certified.chain[1].block.events[0].body.evidence,lineage.root.reception.packetId.slice(7));
 assert.equal(lineage.hops.length,stage==='windows'?0:stage==='mac'?1:2);
 async function accept(packet,site,dir){
  const store=workspace(dir);
  const r=await receive({packet,settlement:site},store);
  const a=await readAsset(r.receipt.imported[0].recordId,store);
  assert.equal(a.asset.kind,'recipe');assert.ok(verify(a.receipt));
  const replay=await call('production_plan',a.receipt.input);
  assert.equal(replay.status,'COMPUTED',replay.error);
  assert.equal(replay.receiptId,a.receipt.receiptId,'Native cross-host replay differs');
  return {store,asset:a.asset,receipt:a.receipt,reception:r.receipt};
 }
 function adapted(parent,cfg){
  const f=structuredClone(parent.receipt.input.fixture);
  const prev=parent.asset.payload.recipe;
  const material=prev.inputs.find(x=>['timber','reclaimed-timber'].includes(x.resource));
  assert.ok(material,'Expected inherited material input');
  f.towns=[cfg.site];
  for(const group of [f.inventory,f.recipes,f.goals])for(const item of group)item.town=cfg.site;
  const recipe=f.recipes.find(x=>x.id===prev.id);assert.ok(recipe);
  recipe.id=cfg.recipe;
  for(const x of recipe.inputs)if(x.resource===material.resource)x.resource=cfg.material;
  for(const lot of f.inventory)if(lot.resource===material.resource)lot.resource=cfg.material;
  return f;
 }
 let prior=lineage.root.transfer;
 // Replay every received hop from its actual carried parent, not from a new fixture.
 for(let i=0;i<lineage.hops.length;i++){
  const hop=lineage.hops[i],cfg=stages[i];
  const {hopDigest,...body}=hop;assert.equal(h(body),hopDigest);
  assert.equal(hop.platform,cfg.platform);assert.equal(hop.parentTransferId,prior.packetId);
  const parent=await accept(prior,cfg.site,join(root,'ancestry-parent-'+i));
  assert.equal(hop.parentAssetId,parent.asset.assetId);
  const child=await accept(hop.transfer,cfg.destination,join(root,'ancestry-child-'+i));
  assert.equal(hop.childAssetId,child.asset.assetId);
  assert.notEqual(child.asset.assetId,parent.asset.assetId);
  assert.equal(canonical(child.receipt.input.fixture),canonical(adapted(parent,cfg)));
  prior=hop.transfer;
 }
 if(stage==='return'){
  const last=await accept(prior,'Windows-return',join(root,'final'));
  assert.equal(last.asset.assetId,lineage.hops[1].childAssetId);
  const bad=structuredClone(prior);bad.entries[0].asset.description='corrupt';
  await assert.rejects(()=>receive({packet:bad,settlement:'Windows-return'},workspace(join(root,'bad'))));
  const receipt={schema:'jubilee.wandering-seed.return/v1',rootAsset,finalAsset:last.asset.assetId,platform:process.platform,arch:process.arch,node:process.version,hops:lineage.hops.map(x=>x.hopDigest),allNativePlansReplayed:true,authority:'none',disposition:'HOLD',actualPhysicalOutput:0,actualFundsMoved:0,actualCurrencyIssued:0};
  mkdirSync(resolve(output),{recursive:true});writeFileSync(join(output,'lineage.json'),JSON.stringify(lineage));writeFileSync(join(output,'return-receipt.json'),JSON.stringify(receipt));
  console.log('FIRST_FRUIT_RETURN '+JSON.stringify(receipt));
 }else{
  const cfg=stages[stage==='windows'?0:1];
  const parent=await accept(prior,cfg.site,join(root,'local-parent'));
  const fixture=adapted(parent,cfg);
  const args={...parent.receipt.input,fixture};
  const plan=await call('production_plan',args);
  assert.equal(plan.status,'COMPUTED',plan.error);
  assert.ok(plan.result.result.goalIds.includes('existing-care'));
  assert.ok(plan.result.result.goalIds.includes('bench-goal'));
  const missing=structuredClone(args);missing.fixture.inventory=missing.fixture.inventory.filter(x=>x.resource!==cfg.material);
  const negative=await call('production_plan',missing);
  assert.equal(negative.status,'COMPUTED',negative.error);
  assert.ok(negative.result.result.goalIds.includes('existing-care'));
  assert.ok(!negative.result.result.goalIds.includes('bench-goal'));
  const child=await plant({receipt:plan,kind:'recipe',selection:cfg.recipe},parent.store);
  assert.notEqual(child.asset.assetId,parent.asset.assetId);
  const ad=await offer({settlement:cfg.site,recordIds:[child.recordId]},parent.store);
  const transfer=await exportAssets({offer:ad,recordIds:[child.recordId],destination:cfg.destination},parent.store);
  const body={schema:'jubilee.wandering-seed.hop/v1',platform:process.platform,arch:process.arch,node:process.version,parentAssetId:parent.asset.assetId,parentTransferId:prior.packetId,childAssetId:child.asset.assetId,material:cfg.material,planReceiptId:plan.receiptId,transfer,negativeReceiptId:negative.receiptId,authority:'none',disposition:'HOLD'};
  const hop={...body,hopDigest:h(body)};
  lineage.hops.push(hop);
  mkdirSync(resolve(output),{recursive:true});writeFileSync(join(output,'lineage.json'),JSON.stringify(lineage));
  console.log('FIRST_FRUIT_HOP '+JSON.stringify({platform:hop.platform,arch:hop.arch,parentAssetId:hop.parentAssetId,childAssetId:hop.childAssetId,material:hop.material,hopDigest:hop.hopDigest,authority:'none'}));
 }
}finally{rmSync(root,{recursive:true,force:true});}
