import {mkdirSync,readFileSync,writeFileSync,readdirSync,linkSync,unlinkSync,lstatSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {canonical,verify} from './engine.mjs';
const MAX=10*1024*1024;
const digest=s=>createHash('sha256').update(s).digest('hex');
export function workspace(dir=process.env.ECON_WORKSPACE){
 if(!dir)throw Error('Set ECON_WORKSPACE to an explicit local directory');
 const root=resolve(dir);mkdirSync(root,{recursive:true,mode:0o700});
 if(!lstatSync(root).isDirectory()||lstatSync(root).isSymbolicLink())throw Error('Invalid workspace directory');
 const key=x=>{if(typeof x!=='string'||!/^sha256:[a-f0-9]{64}$/.test(x))throw Error('Invalid record ID');return join(root,x.slice(7)+'.json');};
 function read(id){const p=key(id),s=lstatSync(p);if(!s.isFile()||s.size>MAX)throw Error('Invalid record file');const text=readFileSync(p,'utf8'),r=JSON.parse(text);if(r.id!==id||'sha256:'+digest(canonical(r.body))!==id)throw Error('Record integrity failure');return r;}
 function save(kind,value,title='Untitled'){
  if(!['scenario','receipt','nursery','crossing','home','ooze','ooze-language'].includes(kind)||typeof title!=='string'||title.length>120)throw Error('Invalid record metadata');
  if(kind==='receipt'&&!verify(value))throw Error('Receipt integrity failure');
  if(kind==='scenario'&&(!value||typeof value!=='object'||Array.isArray(value)))throw Error('Scenario must be an object');
  const body={schema:'jubilee.workbench.workspace/v1',kind,title,value},text=canonical(body);
  if(Buffer.byteLength(text)>MAX-1024)throw Error('Record too large');
  const id='sha256:'+digest(text),record={id,body},target=key(id),tmp=join(root,'.tmp-'+randomUUID());
  writeFileSync(tmp,JSON.stringify(record),{flag:'wx',mode:0o600});
  try{try{linkSync(tmp,target);}catch(e){if(e.code!=='EEXIST')throw e;read(id);}}finally{unlinkSync(tmp);}
  return record;
 }
 function list(){return readdirSync(root).filter(x=>/^[a-f0-9]{64}\.json$/.test(x)).sort().slice(0,1000).map(x=>{const id='sha256:'+x.slice(0,-5);try{const r=read(id);return {id,kind:r.body.kind,title:r.body.title};}catch{return {id,kind:'CORRUPT',title:'Integrity check refused'};}});}
 return {save,read,list};
}
