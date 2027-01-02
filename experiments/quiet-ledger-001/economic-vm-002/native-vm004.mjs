// Native VM004 execution gate; only public synthetic operands, no assets.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const upstream=process.env.RELATTE_ROOT;
if(!upstream)throw Error('Pinned reLATTE checkout required');
const {
 LocalReceiver,RelatteVm,createVmManifest,createWasmVmPackage,generateP256KeyPair,
 proposeWasmVm,createVm004Offer,createVm004Ack,createVm004Grant,runVm004Lease,
 verifyVm004Offer,verifyVm004Ack,verifyVm004Grant,verifyVm004Usage,verifyWasmExecutionWitness
}=await import(pathToFileURL(resolve(upstream,'src/index.ts')).href);
const bytes=Buffer.from('0061736d0100000001070160027f7f017f03020100070801047374657000000a0e010c0020014100200120004d1b0b','hex');
const now=()=>new Date().toISOString();
const later=ms=>new Date(Date.now()+ms).toISOString();
const ident=label=>({world_id:'world:'+label,particular:'particular:'+label,runtime_id:'runtime:'+label+'-'+randomUUID()});
const root=await mkdtemp(join(tmpdir(),'jubilee-vm002-'));
const output=resolve(process.env.PUBLIC_RECEIPTS??'public-receipts');
const bounded=x=>Number.isSafeInteger(x)&&x>=0&&x<=1000;
const manifest=createVmManifest(8,1);
const parent=new RelatteVm(manifest,ident('jubilee-source'));
const guest=parent.spawnGuest(ident('jubilee-guest'));guest.increment();
const sender=await generateP256KeyPair();
const parent_crossing=await guest.proposeSelf(sender,now());
const pkg=createWasmVmPackage(manifest,bytes,1500);
const wasm_crossing=await proposeWasmVm({manifest,parent_crossing,wasm_bytes:bytes,package:pkg,signing_keys:sender,created_at:now()});
const candidate={manifest,parent_crossing,wasm_crossing,package:pkg,wasm_bytes:bytes};
async function run(label,left,right){
 assert.ok(bounded(left)&&bounded(right));
 const receiver=await LocalReceiver.create(join(root,label),{world_id:'world:'+label,receiver_particular:'particular:'+label,contract_ref:'contract:vm004-execution/v0'});
 const peer=await generateP256KeyPair(), witness=await generateP256KeyPair();
 const pins={sender_public_key:sender.publicKeyJwk,receiver_public_key:peer.publicKeyJwk,receiver_world_id:receiver.config.world_id,receiver_particular:receiver.config.receiver_particular};
 const offer=await createVm004Offer({candidate,sender_keys:sender,pins,sender_world_id:'world:jubilee-source',sender_particular:'particular:jubilee-source',left,right,created_at:now(),expires_at:later(10*60*1000)});
 assert.ok(await verifyVm004Offer(candidate,offer,pins));
 const ack=await createVm004Ack({candidate,offer,pins,receiver_keys:peer,created_at:now()});
 const receive_receipt=await receiver.receive(wasm_crossing,now());
 const admit_receipt=await receiver.dispose(wasm_crossing.crossing_id,'ADMIT',now(),{admit_effect:'relatte-wasm-vm-launch'});
 const evidence={receive_receipt,admit_receipt,owner:{world_id:receiver.config.world_id,receiver_particular:receiver.config.receiver_particular,contract_ref:receiver.config.contract_ref,public_key:structuredClone(receive_receipt.signing.public_key)}};
 const handshake={candidate,offer,ack,pins};
 const grant=await createVm004Grant({handshake,evidence,receiver_keys:peer,created_at:now(),expires_at:later(120000)});
 const lease={...handshake,evidence,grant};
 const args={lease,host_root:receiver.root,receiver_keys:peer,witness_keys:witness,pinned_witness_key:witness.publicKeyJwk,successor:ident(label+'-successor'),runner_label:label,observed_at:now()};
 const observed=await runVm004Lease(args);
 const receipt=observed.observed.receipt;
 assert.equal(observed.observed.run.result,right<=left?right:0);
 assert.ok(await verifyVm004Ack(candidate,offer,ack,pins));
 assert.ok(await verifyVm004Grant(lease));
 assert.ok(await verifyWasmExecutionWitness({candidate,evidence,receipt,pinned_witness_key:witness.publicKeyJwk}));
 assert.ok(await verifyVm004Usage({lease,receipt:observed.usage_receipt,witness_receipt:receipt,pinned_witness_key:witness.publicKeyJwk}));
 await assert.rejects(runVm004Lease(args));
 const altered=structuredClone(receipt);altered.extensions.vm003.observed_result+=1;
 assert.equal(await verifyWasmExecutionWitness({candidate,evidence,receipt:altered,pinned_witness_key:witness.publicKeyJwk}),false);
 return {label,offer,ack,pins,evidence,grant,witness_receipt:receipt,pinned_witness_key:witness.publicKeyJwk,usage_receipt:observed.usage_receipt,result:observed.observed.run.result,settlement:false};
}
try{
 const results=await Promise.all([run('hearth-host',1000,300),run('control-host',1000,300),run('overspend-host',100,300)]);
 assert.equal(results[0].result,results[1].result);assert.notEqual(results[0].witness_receipt.receipt_id,results[1].witness_receipt.receipt_id);
 const {wasm_bytes,...carrier}=candidate;
 await mkdir(output,{recursive:true});
 await writeFile(join(output,'vm002-public.json'),JSON.stringify({candidate:{...carrier,wasm_base64:bytes.toString('base64')},results,scope:'single-runner synthetic hosts; no independently enrolled physical peers; execution evidence not economic admission',settlement:false},null,2)+'\n');
 console.log(JSON.stringify({results:results.map(x=>({label:x.label,result:x.result,receipt:x.usage_receipt.receipt_id})),settlement:false}));
}finally{await rm(root,{recursive:true,force:true});}
