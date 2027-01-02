// Read-only native JAR;VIS bridge. Synthetic proposals, not compatibility or effect evidence.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {specimen} from '../compost-market-001/market.mjs';
import {ripple} from './ripple.mjs';
const PIN='f8233b411f3ebc828f480f9471796a343393c7ec';
const STATIC_PIN='e25bb810295c79b2b663f8bd8f8b5fe278c82914';
export async function nativeReceipt(root){
 assert.ok(root,'JARVIS_ROOT required');
 root=resolve(root);
 assert.equal(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),PIN);
 assert.equal(execFileSync('git',['-C',root,'status','--porcelain','--untracked-files=all'],{encoding:'utf8'}).trim(),'');
 for(const [path,sha] of [['src/recursive-workshop.mjs','b69cf4b914d0dcfc689c91078f181827d89f93a6'],['src/journal.mjs','82269c72bef0747afe748d180b32473c959f0df5']]){
  const bytes=await readFile(join(root,path));
  assert.equal(createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex'),sha);
 }
 const native=await import(pathToFileURL(join(root,'src/recursive-workshop.mjs')).href);
 assert.equal(native.SOURCE_COMMIT,STATIC_PIN);
 assert.equal(await native.verifyPinnedKernel(),true);
 const dir=await mkdtemp(join(tmpdir(),'carparts-native-'));
 try{
  const engine=await native.RecursiveWorkshop.open({journalPath:join(dir,'events.jsonl')});
  const source=specimen(40001,'failed-generation')??specimen(40000,'failed-generation');
  assert.ok(source);
  const objective='Build a community food and music workshop using recovered insulation';
  const result=await engine.ask(objective);
  const again=await engine.ask(objective);
  assert.deepEqual(result.plan,again.plan);assert.deepEqual(result.family,again.family);
  assert.equal(result.plan.schema,'static-os.recomposer-plan/v0');
  assert.equal(result.family.schema,'static-os.witness-candidate-family/v0');
  assert.equal(result.plan.external_effect,false);
  assert.equal(result.stored,false);assert.equal(result.dispatched,false);
  assert.equal(engine.summary().feedbackEvents,0);
  assert.equal(engine.summary().artifactObservations,0);
  const simulated=ripple(source,'RECURSE');
  return {schema:'carparts.native-proposal-receipt/v1',jarvisCommit:PIN,staticCommit:STATIC_PIN,parent:{seed:source.seed,shock:source.shock,id:source.parent.id,material:source.parent.material},objective,plan:result.plan,family:result.family,simulation:{horizons:simulated.horizons},relation:'adjacent native proposal; no validated part compatibility or causal influence on simulation',authority:'none',realSettlement:false};
 }finally{await rm(dir,{recursive:true,force:true})}
}
if(process.env.JARVIS_ROOT)console.log(JSON.stringify(await nativeReceipt(process.env.JARVIS_ROOT),null,2));
else throw Error('JARVIS_ROOT required');
