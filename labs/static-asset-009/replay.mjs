import {readFile,writeFile,mkdtemp,mkdir,copyFile,rm,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,basename} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const plan=JSON.parse(await readFile(new URL('./plan.json',import.meta.url),'utf8'));
const root=new URL('../../',import.meta.url);
const bytes=async p=>readFile(new URL(p,root));
const gitBlob=b=>createHash('sha1').update('blob '+b.length).update(Buffer.from([0])).update(b).digest('hex');
const pins=[['labs/open-works-001/inventory.mjs','806529233cf84c8546a289253f3b4f13fae2fbfa'],['labs/open-works-001/inventory.test.mjs','b483368de006d6c4cf86768dfffd858a024422ce'],['labs/static-asset-008/humus.mjs','d81a2c7b196e6581f6932f3b58b9d1016fea9897'],...plan.pilot.sourceFiles.map(x=>[x.path,x.blob])];
for(const [p,hash] of pins)assert.equal(gitBlob(await bytes(p)),hash,'HOLD source mismatch '+p);
const {inventory,compare,summary}=await import('../open-works-001/inventory.mjs');
const {resolveCatalog}=await import('../static-asset-008/humus.mjs');
const checks=[],ok=(n,v)=>{assert.ok(v,n);checks.push(n)};
ok('candidate plan only',plan.schema==='hummus-1'&&!plan.actualCustomer&&!plan.operationsAuthorized&&!plan.contactAuthorized&&!plan.submissionAuthorized);
ok('seven separate field gates',plan.gates.length===7&&new Set(plan.gates.map(g=>g.id)).size===7);
for(const [,p] of plan.links)await bytes(p);ok('fourteen source-owned desk links exist',plan.links.length===14);
const html=(await bytes('labs/static-asset-009/index.html')).toString();ok('all local navigation links present',plan.links.every(([,p])=>html.includes('href="../../'+p+'"')));ok('no executable browser scripts or submission form',!/<script\b|<form\b/i.test(html));
const temp=await mkdtemp(join(await realpath(tmpdir()),'hummus-public-'));
try{
 const a=join(temp,'source'),b=join(temp,'copy');await mkdir(a);await mkdir(b);
 for(const s of plan.pilot.sourceFiles){const n=basename(s.path);await writeFile(join(a,n),await bytes(s.path));await copyFile(join(a,n),join(b,n));}
 const first=await inventory(a);assert.deepEqual(await inventory(a),first);checks.push('exact source inventory repeat');
 const good=compare(first,await inventory(b));ok('intact public source copy matches',good.match);
 const changed=basename(plan.pilot.sourceFiles[0].path),missing=basename(plan.pilot.sourceFiles[1].path);
 const original=await readFile(join(b,changed));const mutation=Buffer.from(original);mutation[0]^=1;await writeFile(join(b,changed),mutation);await rm(join(b,missing));await writeFile(join(b,'synthetic-extra.txt'),'synthetic extra');
 const bad=compare(first,await inventory(b));assert.deepEqual(bad.changed,[changed]);assert.deepEqual(bad.missing,[missing]);assert.deepEqual(bad.added,['synthetic-extra.txt']);checks.push('same-length change, missing and added detected');
 ok('source copy unchanged',compare(first,await inventory(a)).match);
 const counts=summary(first);ok('count projection excludes names and digests',!Object.hasOwn(counts,'files')&&!JSON.stringify(counts).includes(first.files[0].sha256)&&counts.publication.startsWith('HOLD'));
 const records=[{id:'sim-one',label:'Public Notes'},{id:'sim-two',label:' public  notes '},{id:'sim-three',label:'Unique Index'}],queries=[{id:'sim-a',label:'Public Notes'},{id:'sim-b',label:'Unique Index'},{id:'sim-c',label:'Absent'}];
 const control=resolveCatalog(records,queries,'first_match_control'),candidate=resolveCatalog(records,queries,'ambiguity_hold');
 ok('HUMUS ambiguity guard exercised on new synthetic labels',control[0].match!==null&&candidate[0].state==='ambiguous_hold'&&candidate[0].match===null&&candidate[1].match==='sim-three'&&candidate[2].state==='missing');
 const test=execFileSync(process.execPath,['--test',new URL('../open-works-001/inventory.test.mjs',import.meta.url).pathname],{encoding:'utf8'});ok('original native Open Works test passes',/# fail 0/.test(test));
 console.log(JSON.stringify({status:'internal_rehearsal_passed',checks,sourcePins:pins.length,publicSourceFiles:first.files.length,publicSourceBytes:first.totalBytes,intactComparison:good.match,deliberateDifferences:{changed:bad.changed.length,missing:bad.missing.length,added:bad.added.length},fieldGate:'HOLD',actualCustomer:false,actualRevenueCents:0,actualOfferSent:false,operationsAuthorized:false,notice:'Native internal public-source byte check, not a client delivery or measured commercial readiness.'},null,2));
}finally{await rm(temp,{recursive:true,force:true})}
