import {readFileSync} from 'node:fs';
import {dispatch,toolList} from './api.mjs';
const [command,...rest]=process.argv.slice(2);
const input=arg=>{if(!arg)return {};const raw=arg==='-'?readFileSync(0,'utf8'):arg.startsWith('@')?readFileSync(arg.slice(1),'utf8'):arg;if(Buffer.byteLength(raw)>10*1024*1024)throw Error('Input too large');return JSON.parse(raw);};
try{
 let result;
 if(command==='tools')result=toolList();
 else if(command==='catalog')result=await dispatch('workbench_catalog');
 else if(command==='examples')result=await dispatch('workbench_examples');
 else if(command==='call'&&rest[0])result=await dispatch(rest[0],input(rest[1]));
 else if(command==='workflow')result=await dispatch('workbench_workflow',input(rest[0]));
 else if(command==='verify')result=await dispatch('workbench_verify',{receipt:input(rest[0])});
 else throw Error('Usage: node cli.mjs tools|catalog|examples|call NAME [JSON|@file|-]|workflow @file|verify @file');
 process.stdout.write(JSON.stringify(result,null,2)+'\n');
 if(['REFUSED','UNAVAILABLE'].includes(result?.status)||result?.valid===false)process.exitCode=2;
}catch(e){process.stderr.write(String(e.message)+'\n');process.exitCode=1;}
