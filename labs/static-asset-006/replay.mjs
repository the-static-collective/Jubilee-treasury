import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {verifyHarvest} from './harvest.mjs';
const pins=[["../static-asset-005/germination.mjs","8109a714d4747d01f376bc50a16d10336b14a23a"],["../static-asset-003/compositions.json","a72bb69bb77e37cdd1e2449232ecb2f0102a7825"],["../field-desk-001/index.html","8b508cf29700e071c49cddd93f63dbe85ab6b2d7"]];
const read=p=>readFileSync(new URL(p,import.meta.url));
for(const [p,blob] of pins){const b=read(p);if(createHash('sha1').update('blob '+b.length).update(Buffer.from([0])).update(b).digest('hex')!==blob)throw Error('HOLD: source pin '+p)}
const engine=await import('../static-asset-005/germination.mjs');
const g=JSON.parse(read(pins[1][0]).toString('utf8'));
const body=read(pins[2][0]).toString('utf8').split('<script>')[1]?.split('\nconst fields=')[0];if(!body)throw Error('Missing Field Desk adapter boundary');
const field=new Function(body+'\nreturn {fieldDesk,deskTest};')();
console.log(JSON.stringify(verifyHarvest(g,engine,field),null,2));
