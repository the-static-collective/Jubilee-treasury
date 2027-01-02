import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {dispatch,toolList} from './api.mjs';import {workspace} from './workspace.mjs';import {replay} from './fruit-exchange/native-holon.mjs';
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'treasury-fruit-'));process.env.ECON_WORKSPACE=tmp;let checks=0;const ck=(x,m)=>{assert.ok(x,m);checks++},no=async(f,m)=>{await assert.rejects(f,undefined,m);checks++};
try {
 ck(toolList().some(t=>t.name==='fruit_exchange_inspect')&&toolList().some(t=>t.name==='fruit_exchange_preserve'),'native discovery');
 ck(workspace().list().length===0,'before');
 const r=await dispatch('fruit_exchange_inspect');
 ck(r.verifiedFixture&&r.disposition==='HOLD_PROPOSAL_ONLY'&&r.authority==='none','signed proof replay');
 ck(r.materials.incoming===9600&&r.materials.stock===9000&&r.materials.residual===600,'cross-generation mass');
 ck(r.candidates.length===3&&r.candidates.filter(x=>x.parents?.includes(r.sourceBirth)).length===2,'same exact ancestor');
 ck(new Set(r.candidates.map(x=>x.id)).size===3,'distinct candidates');
 ck(r.holon.nodes.length===3&&r.holon.claims===0&&r.holon.lots===0&&r.holon.obligations===0,'original native HOLON no implicit issuance');
 ck(r.actualSettlementCents===0&&r.actualInventoryAdded===0&&r.actualPeopleFed===0,'no external claim');
 ck(workspace().list().length===0,'inspection did not save');
 await no(()=>dispatch('fruit_exchange_preserve',{confirm:false,expectedProof:r.proof}),'no confirm');
 await no(()=>dispatch('fruit_exchange_preserve',{confirm:true,expectedProof:'0'.repeat(64)}),'wrong proof');
 await no(()=>dispatch('fruit_exchange_inspect',{path:'arbitrary'}),'no arbitrary path');
 const rec=await dispatch('fruit_exchange_preserve',{confirm:true,expectedProof:r.proof});
 ck(rec.body.kind==='crossing'&&rec.body.value.proof===r.proof,'native immutable workspace save');
 ck((await dispatch('workspace_read',{id:rec.id})).body.value.nativeResult===r.nativeResult,'native workspace round trip');
 ck((await dispatch('workspace_list')).length===1,'only one held crossing');
 const again=await dispatch('fruit_exchange_preserve',{confirm:true,expectedProof:r.proof});ck(again.id===rec.id&&workspace().list().length===1,'duplicate save idempotent');
 const proof=new URL('./fruit-exchange/inherited/SUCCESSION-PROOF.json',import.meta.url),original=fs.readFileSync(proof);try{const tamper=Buffer.from(original);tamper[25]^=1;fs.writeFileSync(proof,tamper);await no(()=>dispatch('fruit_exchange_inspect'),'tampered proof refused')}finally{fs.writeFileSync(proof,original)}
 const cfg={mode:'synthetic-only',people:['fixture-steward'],cash:{}};assert.throws(()=>replay(cfg,[{id:'mint',type:'issue',actor:'fixture-steward',act:'missing-agreement'}]));checks++;
 const out={checks,result:r,recordId:rec.id};fs.writeFileSync(process.env.CROSS_RECEIPT||'REPLAY-FRUIT-CROSS.json',JSON.stringify(out,null,2));console.log('PASS',checks,'native Treasury integration checks')
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
