import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {inspectStaticAsset} from '../static-asset-001/register.mjs';
import {reviewHerbarium} from '../static-asset-002/herbarium.mjs';
import {inspectGrafts} from '../static-asset-003/grafting.mjs';
import {verifyPollination} from './pollination.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const p=read('./plan.json'),g=read('../static-asset-003/compositions.json'),a=read('../static-asset-001/maddlib.json'),h=read('../static-asset-002/catalog.json');
reviewHerbarium(h,inspectStaticAsset(a));inspectGrafts(g,a,h);
if(process.argv.length!==3)throw Error('Supply pinned DANDELION worktree');
const content={};for(const s of p.sources){const b=readFileSync(resolve(process.argv[2],s.path));if(createHash('sha1').update('blob '+b.length).update(Buffer.from([0])).update(b).digest('hex')!==s.blob)throw Error('HOLD: source pin '+s.key);content[s.key]=b.toString('utf8')}
const result=verifyPollination(p,g,content.seeds,JSON.parse(content.harvest),JSON.parse(content.atlas),JSON.parse(content['first-fruits']));console.log(JSON.stringify(result,null,2));
