import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {verifyStaticAsset} from './register.mjs';
const a=JSON.parse(readFileSync(new URL('./maddlib.json',import.meta.url),'utf8'));
const r=verifyStaticAsset(a);
const roots={'the-static-collective/trust':process.argv[2],'the-static-collective/Jubilee-treasury':process.argv[3]};
if(process.argv.length!==4)throw Error('Usage: node labs/static-asset-001/replay.mjs /pinned/trust-worktree /pinned/treasury-worktree');
for(const s of a.sources){const b=readFileSync(resolve(roots[s.repository],s.path));const blob=createHash('sha1').update('blob '+b.length+'\\0'.replace('\\0','\0')).update(b).digest('hex');if(blob!==s.blob)throw Error('HOLD: source bytes differ '+s.id);}
console.log(JSON.stringify({...r,sourceBytesMatched:a.sources.length,authority:'HOLD — matching bytes do not establish rights or truth'},null,2));
