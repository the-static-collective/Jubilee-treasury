import { readdir, lstat, open, realpath } from 'node:fs/promises';
import { constants } from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

// Narrow local-only proof: a flat, authorized directory of ordinary files.
// Restricted manifest includes names and hashes. Public sharing is never automatic.
export async function inventory(directory) {
  const root = resolve(directory);
  if ((await lstat(root)).isSymbolicLink() || await realpath(root) !== root) throw Error('Use a canonical directory without symlink components');
  if (!(await lstat(root)).isDirectory()) throw Error('Not a directory');
  if (typeof constants.O_NOFOLLOW !== 'number') throw Error('No safe no-follow flag on this host');
  const entries = (await readdir(root, { withFileTypes: true })).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
  if (entries.length > 100) throw Error('Scope exceeds 100 entries');
  const files = []; let totalBytes = 0;
  for (const entry of entries) {
    if (!entry.isFile()) throw Error('Non-regular entry; stop and review scope');
    const handle = await open(join(root, entry.name), constants.O_RDONLY | constants.O_NOFOLLOW | (constants.O_NONBLOCK || 0));
    try {
      const before = await handle.stat({bigint:true});
      if (!before.isFile() || before.nlink !== 1n || before.size > 10_000_000n || totalBytes + Number(before.size) > 50_000_000) throw Error('File type, link or size outside scope');
      const bytes = Buffer.alloc(Number(before.size));
      let offset = 0;
      while (offset < bytes.length) {
        const {bytesRead} = await handle.read(bytes,offset,bytes.length-offset,offset);
        if (!bytesRead) throw Error('File changed during read');
        offset += bytesRead;
      }
      const after = await handle.stat({bigint:true});
      const current = await lstat(join(root, entry.name),{bigint:true});
      const same = (a,b)=>a.dev===b.dev && a.ino===b.ino && a.size===b.size && a.mtimeNs===b.mtimeNs && a.ctimeNs===b.ctimeNs;
      if (!same(before,after) || !same(after,current)) throw Error('File changed during read');
      files.push({name:entry.name,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
      totalBytes += bytes.length;
    } finally { await handle.close(); }
  }
  const endNames = (await readdir(root)).sort();
  if (!isDeepStrictEqual(endNames,files.map(f=>f.name))) throw Error('Directory entries changed during scan');
  return {schema:'open-works-inventory/1',classification:'restricted-local',files,totalBytes};
}
export function compare(expected, actual) {
  if (expected?.schema !== 'open-works-inventory/1' || actual?.schema !== expected.schema) throw Error('Invalid manifest schema');
  const asMap = m=>{const map=new Map();for(const f of m.files){if(typeof f.name!=='string'||map.has(f.name)||!Number.isSafeInteger(f.bytes)||f.bytes<0||!/^[a-f0-9]{64}$/.test(f.sha256))throw Error('Invalid manifest entry');map.set(f.name,f);}return map;};
  const a=asMap(expected),b=asMap(actual);
  const missing=[...a.keys()].filter(k=>!b.has(k)), added=[...b.keys()].filter(k=>!a.has(k));
  const changed=[...a.keys()].filter(k=>b.has(k)&&(a.get(k).bytes!==b.get(k).bytes||a.get(k).sha256!==b.get(k).sha256));
  return {classification:'restricted-local',match:!missing.length&&!added.length&&!changed.length,missing,added,changed};
}
export function summary(manifest) {
  return {schema:'open-works-counts/1',fileCount:manifest.files.length,totalBytes:manifest.totalBytes,publication:'HOLD: owner review required'};
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [mode,dir,other] = process.argv.slice(2);
    if (!dir || !['scan','summary','compare'].includes(mode) || (mode==='compare'&&!other)) throw Error('Usage: node inventory.mjs scan|summary DIR; or compare DIR OTHER_DIR');
    const manifest = await inventory(dir);
    const result = mode==='scan'?manifest:mode==='summary'?summary(manifest):compare(manifest,await inventory(other));
    console.log(JSON.stringify(result,null,2));
    if (mode==='compare'&&!result.match) process.exitCode=2;
  } catch(e) { console.error('HOLD: '+e.message); process.exitCode=1; }
}
