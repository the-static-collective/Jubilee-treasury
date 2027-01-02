import assert from 'node:assert/strict';
import {it} from 'node:test';
import {network} from 'hardhat';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fixtures,caseDigest} from '../economic-vm-003/fixtures.mjs';

void it('polyphonic public synthetic vectors through native FHE mock ledger',async()=>{
 const {fhevm,viem}=await network.create();
 const publicClient=await viem.getPublicClient();
 assert.equal(await publicClient.getChainId(),31337);
 const [steward,human,agent]=await viem.getWalletClients();
 const observations=[];
 for(const c of fixtures){
  const ledger=await viem.deployContract('QuietLedger');
  for(const w of [human,agent]){
   const client=await viem.getContractAt('QuietLedger',ledger.address,{client:{wallet:w}});
   await client.write.enroll();
  }
  const move=async(to:typeof human,n:bigint)=>{
   const p=await fhevm.helpers.encryptUint64({value:n,contractAddress:ledger.address,userAddress:steward.account.address});
   await ledger.write.transfer([to.account.address,p.externalEuint64,p.inputProof]);
  };
  const balance=async(w:typeof human)=>BigInt(await fhevm.helpers.decryptUint64({euint64:await ledger.read.balanceHandle([w.account.address]),contractAddress:ledger.address,userAddress:w.account.address}));
  if(c.balance!==1000)await move(agent,BigInt(1000-c.balance));
  const before=await balance(steward),recipientBefore=await balance(human);
  assert.equal(before,BigInt(c.balance));
  await move(human,BigInt(c.request));
  const after=await balance(steward),recipientAfter=await balance(human);
  const moved=recipientAfter-recipientBefore;
  assert.equal(before-after,moved);
  assert.equal(after+recipientAfter+await balance(agent),1000n);
  observations.push({caseDigest:caseDigest(c),target:'zama-fhe-mock',evidenceClass:'local-mock-observation',result:Number(moved)});
 }
 const dir=resolve(process.env.PUBLIC_RECEIPTS??'public-receipts');
 await mkdir(dir,{recursive:true});
 await writeFile(join(dir,'zama-polyphonic.json'),JSON.stringify({chainId:31337,scope:'public synthetic FHE mock; not live FHE or independent attestation',observations},null,2)+'\n');
});
