import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {inspectStaticAsset} from '../static-asset-001/register.mjs';
import {verifyHerbarium} from './herbarium.mjs';
const c=JSON.parse(readFileSync(new URL('./catalog.json',import.meta.url),'utf8')),a=JSON.parse(readFileSync(new URL('../static-asset-001/maddlib.json',import.meta.url),'utf8'));
const r=verifyHerbarium(c,inspectStaticAsset(a));
const roots={'the-static-collective/HUMKIN':{'de27fdb7681b1c7052eeced2788a894750cfe144':process.argv[2],'1188184c1847db153c3cf9ae5e184c381062a821':process.argv[3]},'the-static-collective/static-os':{'2833ee03e26a4492138d2167f2102c674bf91970':process.argv[4],'c75218dec43b82d3c3e7fc43b823df130c1dc540':process.argv[5]}};
if(process.argv.length!==6)throw Error('Supply four pinned public worktrees');
for(const s of c.specimens)for(const p of s.sources){const b=readFileSync(resolve(roots[p.repository][p.commit],p.path)),h=createHash('sha1').update('blob '+b.length).update(Buffer.from([0])).update(b).digest('hex');if(h!==p.blob)throw Error('HOLD: source pin '+p.id)}
console.log(JSON.stringify({...r,newSourceBytesMatched:8,notice:'No donor execution or rights verification'},null,2));
