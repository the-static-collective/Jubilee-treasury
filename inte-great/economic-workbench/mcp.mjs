// Legacy MCP stdio (2025-06-18 / 2025-11-25). No network listener.
import {createInterface} from 'node:readline';
import {dispatch,toolList} from './api.mjs';
const versions=['2025-06-18','2025-11-25'];let initialized=false,ready=false;
const send=x=>process.stdout.write(JSON.stringify({jsonrpc:'2.0',...x})+'\n');
const error=(id,code,message)=>send({id,error:{code,message}});
for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
 let m;
 try{if(Buffer.byteLength(line)>10*1024*1024)throw Error('oversized');m=JSON.parse(line);}
 catch{error(null,-32700,'Invalid or oversized JSON');continue;}
 if(!m||m.jsonrpc!=='2.0'||typeof m.method!=='string'||Array.isArray(m)){error(m?.id??null,-32600,'Invalid request');continue;}
 const hasId=Object.hasOwn(m,'id');
 if(!hasId){if(m.method==='notifications/initialized'&&initialized)ready=true;continue;}
 try{
 let result;
 if(m.method==='initialize'){
  const wanted=m.params?.protocolVersion;
  if(typeof wanted!=='string'||initialized)throw Error('Invalid initialize');
  initialized=true;result={protocolVersion:versions.includes(wanted)?wanted:versions[0],capabilities:{tools:{}},serverInfo:{name:'jubilee-economic-workbench',version:'0.1.0'},instructions:'Synthetic research instruments. No spending, settlement, or real resource admission. Explicit local workspace writes only.'};
 }else if(m.method==='ping')result={};
 else if(!ready){error(m.id,-32002,'Initialize first');continue;}
 else if(m.method==='tools/list')result={tools:toolList()};
 else if(m.method==='tools/call'){
  const name=m.params?.name;
  if(!toolList().some(t=>t.name===name)){error(m.id,-32602,'Unknown tool');continue;}
  try{const r=await dispatch(name,m.params.arguments??{});result={content:[{type:'text',text:JSON.stringify(r)}],isError:['REFUSED','UNAVAILABLE'].includes(r?.status)};}
  catch(e){result={content:[{type:'text',text:String(e.message)}],isError:true};}
 }else{error(m.id,-32601,'Method not found');continue;}
 send({id:m.id,result});
 }catch(e){error(m.id,-32602,String(e.message));}
}
