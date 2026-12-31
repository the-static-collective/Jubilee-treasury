import assert from 'node:assert/strict';
import {test} from 'node:test';
// Plaintext reference oracle ONLY. Not an FHE implementation.
class Ledger {
  balances=new Map([['steward',1000n]]);
  spend=new Set(['steward']); receipts=new Set();
  enroll(a){if(this.balances.has(a))throw Error('duplicate');this.balances.set(a,0n)}
  permit(c,a,p){if(c!=='steward'||a==='steward'||!this.balances.has(a))throw Error('forbidden');p?this.spend.add(a):this.spend.delete(a)}
  witness(c,r){if(c!=='steward'||!r||this.receipts.has(r))throw Error('invalid');this.receipts.add(r)}
  transfer(a,b,n){if(!this.spend.has(a)||!this.balances.has(b)||a===b||typeof n!=='bigint'||n<0n||n>2n**64n-1n)throw Error('invalid');const moved=n<=this.balances.get(a)?n:0n;this.balances.set(a,this.balances.get(a)-moved);this.balances.set(b,this.balances.get(b)+moved)}
}
function setup(){const l=new Ledger();l.enroll('human');l.enroll('agent');return l}
test('fixed supply and confidential transfer oracle',()=>{const l=setup();l.transfer('steward','human',300n);assert.equal(l.balances.get('human'),300n);assert.equal(l.balances.get('steward'),700n)});
test('insufficient funds no-op',()=>{const l=setup();l.transfer('steward','human',1001n);assert.equal(l.balances.get('human'),0n)});
test('witness never grants spending or credits',()=>{const l=setup();l.witness('steward','opaque');assert.equal(l.balances.get('agent'),0n);assert.throws(()=>l.transfer('agent','human',0n));assert.throws(()=>l.witness('steward','opaque'))});
test('permission separate and revocable',()=>{const l=setup();l.transfer('steward','agent',50n);assert.throws(()=>l.permit('agent','agent',true));l.permit('steward','agent',true);l.transfer('agent','human',10n);l.permit('steward','agent',false);assert.throws(()=>l.transfer('agent','human',1n));assert.equal(l.balances.get('human'),10n)});
test('conservation under repeated transfers',()=>{const l=setup();l.permit('steward','human',true);l.permit('steward','agent',true);const a=['steward','human','agent'];for(let i=0;i<1000;i++){l.transfer(a[i%3],a[(i+1)%3],BigInt((i*73)%1100));assert.equal([...l.balances.values()].reduce((x,y)=>x+y,0n),1000n);assert.ok([...l.balances.values()].every(x=>x>=0n))}});
test('invalid destinations and amounts',()=>{const l=setup();assert.throws(()=>l.transfer('steward','unknown',1n));assert.throws(()=>l.transfer('steward','steward',1n));assert.throws(()=>l.transfer('steward','human',-1n));assert.throws(()=>l.transfer('steward','human',2n**64n))});
