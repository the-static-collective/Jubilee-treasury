import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {dispatch,toolList} from './api.mjs';
const host='127.0.0.1',port=Number(process.env.ECON_PORT??8765);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid port');
const origin='http://'+host+':'+port,token=randomBytes(32).toString('hex');
const assets={'/habitation.js':['habitation.js','text/javascript; charset=utf-8'],'/evolution.js':['evolution.js','text/javascript; charset=utf-8'],'/':['index.html','text/html; charset=utf-8'],'/app.js':['app.js','text/javascript; charset=utf-8'],'/style.css':['style.css','text/css; charset=utf-8']};
const server=createServer(async(req,res)=>{
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'"};
 const reply=(code,data,type='application/json; charset=utf-8')=>{res.writeHead(code,{...headers,'Content-Type':type});res.end(typeof data==='string'||Buffer.isBuffer(data)?data:JSON.stringify(data));};
 try{
 if(req.headers.host!==host+':'+port||req.headers.origin&&req.headers.origin!==origin){reply(403,{error:'Origin refused'});return;}
 if(req.method==='GET'&&Object.hasOwn(assets,req.url)){const [file,type]=assets[req.url];reply(200,readFileSync(new URL(file,import.meta.url)),type);return;}
 if(req.method==='GET'&&req.url==='/session'){if(req.headers['sec-fetch-site']&& !['same-origin','none'].includes(req.headers['sec-fetch-site'])){reply(403,{error:'Cross-site refused'});return;}reply(200,{token,tools:toolList()});return;}
 if(req.method!=='POST'||req.url!=='/invoke'){reply(404,{error:'Not found'});return;}
 if(req.headers.origin!==origin||req.headers['x-workbench-token']!==token||req.headers['content-type']!=='application/json'){reply(403,{error:'Session refused'});return;}
 let n=0;const chunks=[];for await(const chunk of req){n+=chunk.length;if(n>10*1024*1024){reply(413,{error:'Input too large'});return;}chunks.push(chunk);}
 const m=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!toolList().some(t=>t.name===m.name))throw Error('Unknown tool');
 reply(200,await dispatch(m.name,m.args??{}));
 }catch(e){if(!res.headersSent)reply(400,{error:String(e.message).slice(0,500)});}
});
server.requestTimeout=30000;server.listen(port,host,()=>console.error('Economic workbench: '+origin));
