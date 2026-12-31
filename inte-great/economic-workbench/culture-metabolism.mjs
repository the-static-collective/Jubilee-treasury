import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {metabolize} from './metabolism.mjs';
import {workspace} from './workspace.mjs';
const sha=x=>'sha256:'+createHash('sha256').update(x).digest('hex');
const need=(v,m)=>{if(!v)throw Error(m);};
export const PINS={
 cannon:['CANNON','479458216ccc5546ad6947ec36ba282aadbefdac'],
 webz:['webZ','83b35070d8d56155156655279bfdcf50aa77794f'],
 gro:['GrO','9e6361105aae335ccb0657092809eef43e7ab4da'],
 press:['lemonPRESS','f091e73d2f64b2237ee828010ae244b39e4070b8'],
 fm:['full-measure-world-layer','c9206d5055ad574a23acb2eceb5f8785a4ad64fe'],
 penny:['Jubilee-treasury','a36777cb87bcfb6b7706b910ba18c4c4b24c73a3'],
 ghot:['GHoT','e35dd470384d864b7b0b629a68dad570875a7df0'],
 relatte:['reLATTE','dcc8cdca84c440aa4294134f020fb7095bf87f24'],
 planz:['planZ','ca050aeb94dfe73a719513cb5cb8dad58ab2783a'],
 graft:['GRAFT','78976228eba243acb489c0aa9c501128904fbda6'],
 jarvis:['JAR-VIS','98388d1bef8e876a5a72e7c20fe6d81d481caae2']
};
function roots(){
 need(process.env.ECON_ENABLE_CULTURE_RETURN==='1','Explicit local culture-return execution opt-in required');
 need(Number(process.versions.node.split('.')[0])>=24,'Node 24+ required for original CANNON runtime');
 return Object.fromEntries(Object.entries(PINS).map(([k,[repo,pin]])=>{
  const env='ECON_CULTURE_'+k.toUpperCase(),p=process.env[env];need(p,'Missing '+env);
  const root=resolve(p),git=args=>execFileSync('git',['-C',root,...args],{encoding:'utf8',timeout:10000,stdio:['ignore','pipe','pipe']}).trim();
  need(git(['rev-parse','HEAD'])===pin&&git(['status','--porcelain','--untracked-files=all'])==='','Donor not at clean pinned cut: '+repo);
  return [k,root];
 }));
}
export async function cultureMetabolism({recordId,steps},store=workspace()){
 const r=roots(),m=await metabolize({recordId,steps},store),last=m.editions.at(-1);
 // CANNON accepts a topic, not GRAFT HTML. Carry a derived text fragment and
 // digest into native CANNON input; do not pretend lemonPRESS received the GRAFT file.
 const topic=('Inherited '+last.artifactId+' — '+last.outputCaptions[0]).slice(0,240);
 const dir=mkdtempSync(join(tmpdir(),'econ-culture-'));
 const paths=Object.fromEntries(['forge','held','use','sovereign','return'].map(k=>[k,join(dir,k)]));
 const flags=obj=>Object.entries(obj).flatMap(([k,v])=>['--'+k,v]);
 const base={webz:r.webz,gro:r.gro},press={...base,press:r.press},use={...press,fm:r.fm,penny:r.penny},sovereign={...use,ghot:r.ghot,relatte:r.relatte},all={...sovereign,planz:r.planz,graft:r.graft,jarvis:r.jarvis};
 const tsx=join(r.fm,'node_modules/tsx/dist/cli.mjs');
 const run=(script,op,args,typed=false)=>{
  const argv=[...(typed?['--experimental-strip-types',tsx]:[]),join(r.cannon,'scripts',script),op,...flags(args)];
  return JSON.parse(execFileSync(process.execPath,argv,{cwd:dir,encoding:'utf8',timeout:120000,maxBuffer:2*1024*1024,stdio:['ignore','pipe','pipe']}));
 };
 try{
  const forge=run('culture-forge.mjs','build',{...base,out:paths.forge,topic});
  const held=run('culture-delivery.mjs','deliver',{...press,forge:paths.forge,out:paths.held});
  const reviewed=run('culture-use-003.mjs','build',{...use,forge:paths.forge,held:paths.held,out:paths.use,variant:'confirmed'},true);
  const signed=run('culture-sovereign-004.mjs','run',{...sovereign,forge:paths.forge,held:paths.held,use:paths.use,out:paths.sovereign},true);
  const opts={...all,forge:paths.forge,held:paths.held,use:paths.use,sovereign:paths.sovereign,out:paths.return};
  const returned=run('culture-return-005.mjs','run',opts,true),verified=run('culture-return-005.mjs','verify',opts,true);
  need(verified.state==='CLOSED_LOOP_COLD_VERIFIED'&&verified.pennyIssued===0&&verified.branchCreated===false&&verified.planUpdated===false,'Downstream verification failed');
  const files={};for(const name of ['culture-offer.json','planz-hold.json','graft-nursery.json','jarvis-attention.json','return-receipt.json']){
   const bytes=readFileSync(join(paths.return,name));need(bytes.length<256*1024,'Return file budget');files[name]={sha256:sha(bytes),body:JSON.parse(bytes.toString('utf8'))};
  }
  const comic=readFileSync(join(paths.forge,'comic.html')),card=readFileSync(join(paths.forge,'field-card.md'));
  need(comic.length<256*1024&&card.length<256*1024,'Artifact budget');
  return {schema:'jubilee.culture-metabolism/v1',mode:'SYNTHETIC_RESEARCH',authority:'none',metabolism:m,bridge:{sourceArtifact:last.artifactId,topic,kind:'DERIVED_TOPIC_NOT_ORIGINAL_FILE_INTAKE'},pins:PINS,forge,held,reviewed,signed,returned,verified,outputs:{comic:{sha256:sha(comic),html:comic.toString('utf8')},fieldCard:{sha256:sha(card),markdown:card.toString('utf8')}},returnFiles:files,actualCurrencyIssued:0,actualPublication:false,disposition:'HOLD'};
 }finally{rmSync(dir,{recursive:true,force:true});}
}
