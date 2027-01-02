import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { network } from 'hardhat';

// Candidate for official Hardhat v3 mock runtime. Never select a remote network.
void describe('QuietLedger encrypted-state gate', async () => {
  const { fhevm, viem } = await network.create();
  const publicClient = await viem.getPublicClient();
  assert.equal(await publicClient.getChainId(), 31337);
  const [steward, human, agent, outsider] = await viem.getWalletClients();
  const addr = (w: typeof steward) => w.account.address;
  const setup = async () => {
    const ledger = await viem.deployContract('QuietLedger');
    const as = (w: typeof steward) => viem.getContractAt('QuietLedger', ledger.address, { client: { wallet: w } });
    for (const w of [human, agent]) await (await as(w)).write.enroll();
    const encrypt = (w: typeof steward, n: bigint, target = ledger.address) =>
      fhevm.helpers.encryptUint64({ value: n, contractAddress: target, userAddress: addr(w) });
    const move = async (a: typeof steward, b: typeof steward, n: bigint) => {
      const p = await encrypt(a, n);
      await (await as(a)).write.transfer([addr(b), p.externalEuint64, p.inputProof]);
    };
    const read = async (owner: typeof steward, viewer = owner) => BigInt(await fhevm.helpers.decryptUint64({
      euint64: await ledger.read.balanceHandle([addr(owner)]),
      contractAddress: ledger.address, userAddress: addr(viewer),
    }));
    const balances = async () => Promise.all([steward,human,agent].map(w => read(w)));
    return {ledger,as,encrypt,move,read,balances};
  };
  void it('genesis, conservation, encrypted overspend and zero', async () => {
    const t=await setup();
    assert.deepEqual(await t.balances(), [1000n,0n,0n]);
    await t.move(steward,human,300n);
    await t.move(steward,agent,200n);
    assert.deepEqual(await t.balances(), [500n,300n,200n]);
    await t.move(steward,agent,501n);
    await t.move(steward,human,0n);
    assert.deepEqual(await t.balances(), [500n,300n,200n]);
    await t.move(steward,agent,2n**64n-1n);
    assert.deepEqual(await t.balances(), [500n,300n,200n]);
  });
  void it('witnessing is not spending; only steward authorizes and revokes', async () => {
    const t=await setup();
    const receipt = ('0x'+'7a'.repeat(32)) as `0x${string}`;
    await t.ledger.write.witness([receipt]);
    assert.equal(await t.ledger.read.witnessed([receipt]),true);
    await assert.rejects(t.ledger.write.witness([receipt]));
    await assert.rejects((await t.as(human)).write.setSpendPermission([addr(human),true]));
    await t.move(steward,human,40n);
    await assert.rejects(t.move(human,agent,5n));
    await t.ledger.write.setSpendPermission([addr(human),true]);
    await t.move(human,agent,5n);
    await t.ledger.write.setSpendPermission([addr(human),false]);
    await assert.rejects(t.move(human,agent,1n));
    assert.deepEqual(await t.balances(),[960n,35n,5n]);
  });
  void it('rejects unauthorized decryption, malformed and cross-context proofs', async () => {
    const t=await setup();
    await t.move(steward,human,100n);
    assert.equal(await t.read(human),100n);
    await assert.rejects(t.read(human,outsider));
    await assert.rejects(t.read(human,steward));
    const p=await t.encrypt(steward,1n);
    await assert.rejects(t.ledger.write.transfer([addr(human),p.externalEuint64,'0x']));
    await t.ledger.write.setSpendPermission([addr(human),true]);
    await assert.rejects((await t.as(human)).write.transfer([addr(agent),p.externalEuint64,p.inputProof]));
    const other=await viem.deployContract('QuietLedger');
    const q=await t.encrypt(steward,1n,other.address);
    await assert.rejects(t.ledger.write.transfer([addr(human),q.externalEuint64,q.inputProof]));
    assert.deepEqual(await t.balances(),[900n,100n,0n]);
  });
  void it('repeated same-context proof is measured, not assumed single-use', async () => {
    const t=await setup();
    const p=await t.encrypt(steward,10n);
    await t.ledger.write.transfer([addr(human),p.externalEuint64,p.inputProof]);
    assert.deepEqual(await t.balances(),[990n,10n,0n]);
    let refused=false;
    try { await t.ledger.write.transfer([addr(human),p.externalEuint64,p.inputProof]); } catch { refused=true; }
    assert.deepEqual(await t.balances(),refused?[990n,10n,0n]:[980n,20n,0n]);
    console.log('Same-context proof reuse:',refused?'refused':'accepted; no one-time intent guarantee');
  });
});
