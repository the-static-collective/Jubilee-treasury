import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {verifyCultivation} from './germination.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url));
const pinned=[['../field-desk-001/index.html','8b508cf29700e071c49cddd93f63dbe85ab6b2d7'],['../static-asset-003/compositions.json','a72bb69bb77e37cdd1e2449232ecb2f0102a7825'],['../germination-008/replay.mjs','4814690857c946325a9421c81bc42988a107cae1']];
for(const [p,blob] of pinned){const b=read(p);if(createHash('sha1').update('blob '+b.length).update(Buffer.from([0])).update(b).digest('hex')!==blob)throw Error('HOLD: source pin '+p)}
const body=read(pinned[0][0]).toString('utf8').split('<script>')[1]?.split('\nconst fields=')[0];if(!body)throw Error('Missing exact Field Desk adapter boundary');
const field=new Function(body+'\nreturn {fieldDesk,deskTest};')();
console.log(JSON.stringify(verifyCultivation(JSON.parse(read(pinned[1][0]).toString('utf8')),field),null,2));
