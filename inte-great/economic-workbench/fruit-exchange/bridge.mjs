import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {workspace} from '../workspace.mjs';
import {replay as holonReplay} from './native-holon.mjs';
const req=(c,m)=>{if(!c)throw Error(m)},sha=x=>createHash('sha256').update(x).digest('hex');
const pin=JSON.parse(fs.readFileSync(new URL('./FIXTURE-PIN.json',import.meta.url),'utf8'));
const path=new URL('./inherited/SUCCESSION-PROOF.json',import.meta.url);
const capsule=JSON.parse(fs.readFileSync(new URL('./CAPSULE-PIN.json',import.meta.url),'utf8'));
function verifySources(){const m=fs.readFileSync(new URL('./inherited/PUBLIC-MANIFEST.json',import.meta.url));req(sha(m)===capsule.manifestSha256,'UNTRUSTED_SOURCE_MANIFEST');const records=JSON.parse(m);req(Object.keys(records).length===capsule.publicSourceMembers,'SOURCE_MEMBER_COUNT');for(const [n,h] of Object.entries(records)){req(!n.startsWith('/')&&!n.split('/').includes('..')&&/^[a-zA-Z0-9_.\/-]+$/.test(n),'SOURCE_PATH');const p=new URL('./inherited/'+n,import.meta.url);req(fs.lstatSync(p).isFile()&&sha(fs.readFileSync(p))===h,'SOURCE_INTEGRITY')}}
async function verified(){
 const st=fs.lstatSync(path);req(st.isFile()&&st.size===pin.size&&st.size<4*1024*1024,'FIXTURE_LENGTH');
 const bytes=fs.readFileSync(path);req(sha(bytes)===pin.fileSha256,'FIXTURE_HASH');verifySources();
 const [{aggregate,admit},G,{hash}]=await Promise.all([import('./inherited/succession.mjs'),import('./inherited/inherited/inherited/genealogy.mjs'),import('./inherited/inherited/inherited/inherited/inherited/inherited/pantry.mjs')]);
 const p=JSON.parse(bytes);req(hash(p.migration.T)===pin.target&&p.expected===pin.result,'TRUST_PIN');
 const a=await admit(p.migration,p.at),r=await aggregate(p.migration,p.chains,p.finishes,p.at);req(hash(r)===pin.result,'RESULT_PIN');
 const prior=G.nativeState(await G.replay(p.migration.sourceTrust,p.migration.sourceChain,p.at)).storage;
 const combined={incoming:prior.incoming+r.materials.incoming-a.source.material.grams,stock:r.materials.stock,residual:prior.residual+r.materials.residual,released:prior.released+r.materials.released};
 req(prior.stock===a.source.material.grams&&combined.incoming===combined.stock+combined.residual+combined.released,'MASS_CONSERVATION');
 const candidates=[{id:r.sourceIdentity,kind:a.source.material.kind,grams:a.source.material.grams,role:'reusable-instrument',status:'HELD_FIXTURE',custody:'successor:'+pin.target},...r.births.map(x=>({id:x.identity,kind:x.kind,grams:x.grams,parents:x.parents,certificate:x.certificate,role:'productive-output',status:'HOLD_CUSTODY_ADMISSION'}))];
 // Original HOLON can inspect synthetic node vocabulary. These are not material
 // reservations, aid receipts, financial claims or actual authority grants.
 const cfg={mode:'synthetic-only',people:['fixture-steward'],cash:{}};
 const events=candidates.map((c,i)=>({id:'candidate-'+i,type:'node',actor:'fixture-steward',node:c.id,kind:c.role==='reusable-instrument'?'CAPABILITY':'MATERIAL',parts:[],approvers:['fixture-steward']}));
 const h=holonReplay(cfg,events);req(h.nodes.length===candidates.length&&h.claims.length===0&&h.lots.length===0&&h.obligations.length===0&&!h.realSettlement,'NO_IMPLICIT_ISSUANCE');
 return {schema:'jubilee.fruit-exchange-crossing/v1',mode:'SYNTHETIC_RESEARCH',authority:'none',disposition:'HOLD_PROPOSAL_ONLY',verifiedFixture:true,proof:pin.fileSha256,target:pin.target,nativeResult:pin.result,sourceBirth:r.sourceIdentity,materials:combined,candidates,holon:{nodes:h.nodes.map(([id,n])=>({id,kind:n.kind})),claims:0,lots:0,obligations:0,realSettlement:false},actualInventoryAdded:0,actualSettlementCents:0,actualPeopleFed:0,limits:['Historical snapshots of migrated custody may be stale','New children require independent custody admission','Synthetic reproduction is not evidence of real material production, use or funding']};
}
export async function inspect(args={}){req(args&&Object.keys(args).length===0,'NO_ARGUMENTS');return verified()}
export async function preserve(args={}){req(args&&Object.keys(args).length===2&&args.confirm===true&&args.expectedProof===pin.fileSha256,'EXACT_EXPLICIT_SAVE');const r=await verified();return workspace().save('crossing',r,'Fruit Exchange 011 — witnessed productive ancestry')}
