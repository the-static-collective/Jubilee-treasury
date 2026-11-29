import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, copyFile, symlink, link, rm, realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { inventory, compare, summary } from './inventory.mjs';
test('actual byte custody, independent known digest, replay, loss and privacy',async()=>{
  const root=await mkdtemp(join(await realpath(tmpdir()),'open-works-'));
  try {
    const a=join(root,'source'),b=join(root,'copy'); await mkdir(a);await mkdir(b);
    await writeFile(join(a,'private-name.txt'),'abc'); await writeFile(join(a,'empty.txt'),'');
    for(const n of ['private-name.txt','empty.txt'])await copyFile(join(a,n),join(b,n));
    const x=await inventory(a);assert.equal(x.files[1].sha256,'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    assert.equal(x.totalBytes,3);assert.deepEqual(x,await inventory(a));assert.equal(compare(x,await inventory(b)).match,true);
    assert.equal(JSON.stringify(summary(x)).includes('private-name'),false);assert.equal(JSON.stringify(summary(x)).includes(x.files[1].sha256),false);
    await writeFile(join(b,'private-name.txt'),'xyz');assert.deepEqual(compare(x,await inventory(b)).changed,['private-name.txt']);
    await rm(join(b,'empty.txt'));await writeFile(join(b,'added.txt'),'new');const diff=compare(x,await inventory(b));assert.deepEqual(diff.missing,['empty.txt']);assert.deepEqual(diff.added,['added.txt']);
    await symlink(join(a,'private-name.txt'),join(b,'alias'));await assert.rejects(inventory(b));await rm(join(b,'alias'));
    await link(join(a,'private-name.txt'),join(b,'hardlink'));await assert.rejects(inventory(b));await rm(join(b,'hardlink'));
    await mkdir(join(b,'nested'));await assert.rejects(inventory(b));await rm(join(b,'nested'),{recursive:true});
    await writeFile(join(b,'large'),Buffer.alloc(10_000_001));await assert.rejects(inventory(b));
    assert.throws(()=>compare(x,{...x,files:[x.files[0],x.files[0]]}));
  }finally{await rm(root,{recursive:true,force:true});}
});
