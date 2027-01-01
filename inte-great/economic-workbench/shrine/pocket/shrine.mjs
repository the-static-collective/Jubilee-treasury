// Local CLI; no remote acquisition, no execution of imported code.
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,existsSync,rmSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';import {tmpdir} from 'node:os';import assert from 'node:assert/strict';
import {pocket,canonical,ROOT} from './src/pocket.mjs';
const here=dirname(fileURLToPath(import.meta.url)),home=join(here,'root/FIRST-FRUIT-004'),root=JSON.parse(readFileSync(join(home,'first-fruit-root.json'),'utf8'));
const hash=s=>createHash('sha256').update(s).digest('hex');
const sha=p=>hash(readFileSync(p));
assert.equal(sha(join(home,'runtime/engine.mjs')),'f54f8b18d47c37702b1411198a3cb680fa86ebe76ac1af2547039e30ac2ef437');
assert.equal(sha(join(home,'graft/unfutures/engine.mjs')),'5e0b9d8c121b01dc0eb75097ae75f0705efa35cede662c28907f6e756980153b');
assert.equal(sha(join(home,'graft/unfutures/generator.mjs')),'b1ad4da92ed0b1ac1c7919b67cd312c48b7bfe385c29ad5293bebe6487f3c9f4');
const {compilePossibilities}=await import('./root/FIRST-FRUIT-004/graft/unfutures/generator.mjs'),P=pocket({root,compile:compilePossibilities,hash});
const args=process.argv.slice(2),[cmd,source,...rest]=args;
const read=p=>p==='root'?P.fresh():JSON.parse(readFileSync(p,'utf8'));
const out=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n',{flag:'wx'});
if(cmd==='grow'){
 const [material,target,output]=rest;assert.ok(output,'grow root|seed.json MATERIAL TARGET new.json');out(output,await P.descend(read(source),material,target));
}else if(cmd==='html'){
 const [output]=rest;assert.ok(output,'html root|seed.json new.html');const s=read(source);await P.validate(s);
 const html=readFileSync(join(here,'POCKET-SHRINE-005.html'),'utf8').replace(/(<script id="shrine-seed" type="application\/json">)[\s\S]*?(<\/script>)/,(_,a,b)=>a+JSON.stringify(s).replaceAll('<','\\u003c')+b);
 writeFileSync(output,html,{flag:'wx'});
}else if(cmd==='verify'){
 const [output]=rest;assert.ok(output&&!existsSync(output),'verify root|seed.json new-receipt.json');const s=read(source);await P.validate(s);
 // Verify original native root (Git blobs, source, checkpoint signatures, original receipt and corruption refusal).
 const t=mkdtempSync(join(tmpdir(),'pocket-shrine-'));
 try{
  execFileSync(process.execPath,[join(home,'restore.mjs'),join(t,'root-restored')],{stdio:['ignore','pipe','pipe'],timeout:120000});
  const rootReceipt=JSON.parse(readFileSync(join(t,'root-restored/restore-receipt.json'),'utf8'));
  process.env.ECON_GRAFT=join(home,'graft');
  const {call,verify}=await import('./root/FIRST-FRUIT-004/runtime/engine.mjs');
  const {workspace}=await import('./root/FIRST-FRUIT-004/runtime/workspace.mjs');
  const {plant,readAsset}=await import('./root/FIRST-FRUIT-004/runtime/nursery.mjs');
  const {offer,exportAssets,receive}=await import('./root/FIRST-FRUIT-004/runtime/carpollination.mjs');
  const native=[];
  for(const x of s.chain){
   const r=await call('production_plan',P.input(x.material));assert.equal(r.status,'COMPUTED');assert.ok(verify(r));assert.equal('sha256:'+hash(canonical(r.result)),x.planDigest);
   const a=workspace(join(t,'sender-'+x.generation)),b=workspace(join(t,'receiver-'+x.generation));
   const planted=await plant({receipt:r,kind:'recipe',selection:'first-bench'},a);
   const o=await offer({settlement:'source-fixture',recordIds:[planted.recordId]},a);
   const packet=await exportAssets({offer:o,recordIds:[planted.recordId],destination:'recipient-fixture'},a);
   const got=await receive({packet,settlement:'recipient-fixture'},b),held=await readAsset(got.receipt.imported[0].recordId,b);
   assert.equal(held.asset.assetId,planted.asset.assetId);assert.equal(held.receipt.receiptId,r.receiptId);
   assert.equal(held.asset.actualEconomicAdmission,false);
   native.push({descendantId:x.id,nativeReceiptId:r.receiptId,nativeRecipeAssetId:held.asset.assetId,localReceptionId:got.receipt.packetId,planDigest:x.planDigest});
  }
  out(output,{schema:'jubilee.pocket-shrine.native-witness/v1',rootDigest:ROOT,rootReceipt,native,platform:process.platform,arch:process.arch,node:process.version,authority:'none',disposition:'HOLD',actualFundsMoved:0,actualCurrencyIssued:0,actualPhysicalOutput:0});
 }finally{rmSync(t,{recursive:true,force:true})}
}else{console.log('node shrine.mjs grow root|seed.json MATERIAL TARGET new.json\nnode shrine.mjs html root|seed.json new.html\nnode shrine.mjs verify root|seed.json new-receipt.json');process.exitCode=2}
