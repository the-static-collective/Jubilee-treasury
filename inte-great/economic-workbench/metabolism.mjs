import {createHash} from 'node:crypto';
import {canonical,call,renderNativeStory} from './engine.mjs';
import {readAsset} from './nursery.mjs';
import {workspace} from './workspace.mjs';
const sha=x=>'sha256:'+createHash('sha256').update(x).digest('hex');
const need=(v,m)=>{if(!v)throw Error(m);};
const key=x=>typeof x==='string'&&/^sha256:[a-f0-9]{64}$/.test(x);
const decode=s=>s.replace(/&(amp|lt|gt|quot|#39);/g,(_,k)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"}[k]));
// Exact native GRAFT HTML grammar only, not a general HTML parser or arbitrary import.
export function extractCaptions(html){
 need(typeof html==='string'&&Buffer.byteLength(html)<=15000&&html.startsWith('<!doctype html>'),'Expected bounded native story HTML');
 const rows=[...html.matchAll(/<section class="card"><span class="number">CARD ([1-5])<\/span><p>([^<]*)<\/p><\/section>/g)];
 need(rows.length>=1&&rows.length<=5&&rows.every((r,i)=>Number(r[1])===i+1),'Native card grammar mismatch');
 return rows.map(r=>decode(r[2]));
}
export async function metabolize({recordId,steps},store=workspace()){
 need(key(recordId)&&Array.isArray(steps)&&steps.length>=1&&steps.length<=4&&steps.every(s=>['reverse','rotate','annotate'].includes(s)),'Select a nursery artifact and 1–4 typed transforms');
 const {asset}=await readAsset(recordId,store);
 need(asset.kind==='artifact'&&asset.inspection==='BYTES_MATCH_ONLY','Expected held native cultural artifact');
 const native=await call('nursery_rehearse');
 need(native.status==='COMPUTED','Native GRAFT '+native.status+': '+native.error);
 need(canonical(native.result.packet)===canonical(asset.payload),'Original artifact differs from fresh native source');
 let packet=native.result.packet;const editions=[],ancestry=new Set([sha(packet.html)]);
 for(let i=0;i<steps.length;i++){
  const parent=sha(packet.html),input=extractCaptions(packet.html),op=steps[i];let captions;
  if(op==='reverse')captions=[...input].reverse();
  else if(op==='rotate')captions=[...input.slice(1),input[0]];
  else captions=input.map(t=>('Reflect: '+t).slice(0,240));
  const request=structuredClone(native.result.request);
  request.syntheticStory={title:'Inherited story / generation '+(i+1),subtitle:'Adapted from '+parent,captions};
  const child=await renderNativeStory(request),childHash=sha(child.html);
  need(child.receipt.artifactDigestSha256===childHash.slice(7)&&canonical(extractCaptions(child.html))===canonical(captions),'Native output did not match recipe');
  need(!ancestry.has(childHash),'Repeated artifact is not a new generation');ancestry.add(childHash);
  editions.push({generation:i+1,operation:op,parentArtifact:parent,artifactId:childHash,inputCaptions:input,outputCaptions:captions,packet:child,sourceRequest:request});
  packet=child;
 }
 const body={schema:'jubilee.metabolism/v1',mode:'SYNTHETIC_RESEARCH',authority:'none',sourceAssetId:asset.assetId,sourceReceiptId:asset.sourceReceiptId,nativeSourceReceiptId:native.receiptId,sourceArtifact:sha(native.result.packet.html),editions,terminalArtifact:sha(packet.html),originalConsumed:false,actualDigitalArtifacts:editions.length,actualCurrencyIssued:0,disposition:'HOLD'};
 return {...body,metabolismId:sha(canonical(body))};
}
