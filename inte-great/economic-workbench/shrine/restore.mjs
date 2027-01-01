// FIRST FRUIT 004 — offline, read-only-with-respect-to-seed reconstruction.
// This is a synthetic economic specimen, not a grant, currency, or physical claim.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync,mkdirSync,mkdtempSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const HERE=dirname(fileURLToPath(import.meta.url));
const ROOT_DIGEST='22de64e012d55f9fe67668ef91de88731607018cdeecbf0c2bab2f35f7d2e896';
const GENESIS='39c3741b090a95da32cc7fe61e0ce909ba12d03a2cfa35d0f21b213e3a140298';
const ROOT_ASSET='sha256:80839b005a1df3f70d6f084525f1a196fe293352435595b7cd40a61e1fd28ecc';
const GRAFT='b89f737490cea77869e18b85602b33f06a4e51c9';
const blobs={
 'runtime/engine.mjs':'a36670d6326fcf651a053c0c00203a7690e767ea',
 'runtime/species.mjs':'fd8ee19fcea8b090c4186b9326afc13cbe20233a',
 'runtime/workspace.mjs':'b948f148c491c6468ecead0bd9e4c7efde968bec',
 'runtime/nursery.mjs':'568063ef96f11a7f0e506fb77ce1ceaeaddac310',
 'runtime/carpollination.mjs':'c6691e2026297584a6debe0e177e460f82fd7add',
 'runtime/jubilochain.mjs':'78146f282c98db1825a7ec675eefb606e7ef7418'
};
const digest=(algorithm,x)=>createHash(algorithm).update(x).digest('hex');
for(const [path,pin] of Object.entries(blobs)){
 const bytes=readFileSync(join(HERE,path));
 assert.equal(digest('sha1',Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes])),pin,'Source mismatch: '+path);
}
const donor=join(HERE,'graft');
const git=(...args)=>execFileSync('git',['-C',donor,...args],{encoding:'utf8',timeout:120000,stdio:['ignore','pipe','pipe']}).trim();
assert.equal(git('rev-parse','HEAD'),GRAFT);
assert.equal(git('remote'),'', 'Offline donor must have no configured remote');
assert.equal(git('status','--porcelain','--untracked-files=all'),'','Donor source modified');
git('fsck','--full','--no-reflogs');
process.env.ECON_GRAFT=donor;
const load=path=>import(pathToFileURL(join(HERE,'runtime',path)).href);
const {call,canonical,verify}=await load('engine.mjs');
const {workspace}=await load('workspace.mjs');
const {readAsset}=await load('nursery.mjs');
const {receive}=await load('carpollination.mjs');
const J=await load('jubilochain.mjs');
const h=x=>digest('sha256',canonical(x));
const root=JSON.parse(readFileSync(join(HERE,'first-fruit-root.json'),'utf8'));
assert.equal(h(root),ROOT_DIGEST);
assert.equal(root.recipeAssetId,ROOT_ASSET);
assert.equal(root.trustedGenesisHash,GENESIS);
const cert=J.restore(root.checkpoint,GENESIS);
assert.equal(cert.chain[0].block.events[0].body.subject,ROOT_ASSET.slice(7));
assert.equal(cert.chain[0].block.events[0].body.evidence,root.planReceiptId.slice(7));
assert.equal(cert.chain[1].block.events[0].body.evidence,root.reception.packetId.slice(7));
const target=resolve(process.argv[2]??join(HERE,'restored'));
assert.ok(!existsSync(target),'Choose a new output directory; existing recovery will not be overwritten');
mkdirSync(dirname(target),{recursive:true});
const scratch=mkdtempSync(join(dirname(target),'.shrine-restore-'));
try{
 const store=workspace(join(scratch,'nursery'));
 const got=await receive({packet:root.transfer,settlement:root.transfer.destination},store);
 assert.equal(canonical(got.receipt),canonical(root.reception),'Genesis reception must reproduce exactly');
 const held=await readAsset(got.receipt.imported[0].recordId,store);
 assert.equal(held.asset.assetId,ROOT_ASSET);
 assert.ok(verify(held.receipt));
 const replay=await call('production_plan',held.receipt.input);
 assert.equal(replay.status,'COMPUTED',replay.error);
 assert.equal(replay.receiptId,root.planReceiptId);
 assert.equal(replay.receiptId,held.receipt.receiptId);
 const bad=structuredClone(root.transfer);bad.entries[0].asset.description='corrupt';
 const badStore=workspace(join(scratch,'corruption-control'));
 await assert.rejects(()=>receive({packet:bad,settlement:root.transfer.destination},badStore));
 rmSync(join(scratch,'corruption-control'),{recursive:true,force:true});
 const receipt={schema:'jubilee.shrine.restore/v1',rootDigest:ROOT_DIGEST,genesisHash:GENESIS,assetId:held.asset.assetId,planReceiptId:replay.receiptId,receptionId:got.receipt.packetId,sourcePin:GRAFT,platform:process.platform,arch:process.arch,node:process.version,corruptionRefused:true,authority:'none',disposition:'HOLD',actualFundsMoved:0,actualCurrencyIssued:0,actualPhysicalOutput:0};
 writeFileSync(join(scratch,'restore-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
 renameSync(scratch,target);
 console.log('SHRINE_RESTORED '+JSON.stringify(receipt));
}catch(e){rmSync(scratch,{recursive:true,force:true});throw e;}
