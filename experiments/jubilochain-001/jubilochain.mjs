// JUBILOCHAIN 001 - bounded federation specimen; Node.js 22+, no dependencies.
import { generateKeyPairSync, createHash, createPublicKey, randomBytes, sign, verify } from 'node:crypto';
import { resolveTxt } from 'node:dns/promises';
import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const canonical = x => {
  if (x === null || typeof x === 'string' || typeof x === 'boolean' || Number.isSafeInteger(x)) return JSON.stringify(x);
  if (Array.isArray(x)) return '[' + x.map(canonical).join(',') + ']';
  if (x && Object.getPrototypeOf(x) === Object.prototype) return '{' + Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',') + '}';
  throw Error('invalid canonical value');
};
const hash = x => createHash('sha256').update(canonical(x)).digest('hex');
const require = (ok, msg) => { if (!ok) throw Error(msg); };
const fields = (o, keys) => o && Object.getPrototypeOf(o) === Object.prototype && JSON.stringify(Object.keys(o).sort()) === JSON.stringify([...keys].sort());
const domainOK = d => typeof d === 'string' && d.length <= 253 && /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(d);
const hex = s => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s);
export function identity() {
  const {publicKey, privateKey} = generateKeyPairSync('ed25519');
  const key = publicKey.export({type:'spki',format:'pem'}).toString();
  return {id:hash(key), key, privateKey:privateKey.export({type:'pkcs8',format:'pem'}).toString()};
}
function envelope(body, who) {
  return {body, key:who.key, signature:sign(null,Buffer.from(canonical(body)),who.privateKey).toString('base64')};
}
function authentic(e) {
  try {
    const k=createPublicKey(e.key);
    return fields(e,['body','key','signature']) && k.asymmetricKeyType==='ed25519' &&
      k.export({type:'spki',format:'pem'}).toString()===e.key &&
      verify(null,Buffer.from(canonical(e.body)),k,Buffer.from(e.signature,'base64')) && Buffer.from(e.signature,'base64').toString('base64')===e.signature;
  } catch { return false; }
}
export function challenge(domain, key, now=Date.now()) {
  require(domainOK(domain),'invalid domain');
  require(createPublicKey(key).asymmetricKeyType==='ed25519','invalid key');
  return {domain, keyId:hash(key), nonce:randomBytes(32).toString('hex'), expires:now+600000};
}
export async function domainProof(c, now=Date.now(), lookup=resolveTxt) {
  require(fields(c,['domain','keyId','nonce','expires']) && domainOK(c.domain) && hex(c.keyId) && hex(c.nonce) && Number.isSafeInteger(c.expires),'invalid challenge');
  require(now<c.expires && c.expires-now<=600000,'expired challenge');
  const expected='jubilo-v1='+hash(c);
  const records=await lookup('_jubilo.'+c.domain);
  require(records.some(r=>r.join('')===expected),'DNS proof missing');
  return {challenge:c, observed:now, method:'dns-txt', simulated:lookup!==resolveTxt};
}
export const txtValue = c => 'jubilo-v1='+hash(c);

// Static, manually admitted operators, not weighted by domains. Epoch rotation is out of scope.
export function genesis(members) {
  require(Array.isArray(members)&&members.length===5,'five operators required');
  const roster=members.map(m=>({id:hash(m.key),key:m.key})).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  require(new Set(roster.map(m=>m.id)).size===5 && roster.every(m=>createPublicKey(m.key).asymmetricKeyType==='ed25519'),'distinct Ed25519 keys required');
  return {protocol:'jubilo/002',epoch:0,quorum:4,roster};
}
function validGenesis(g) {
  require(fields(g,['protocol','epoch','quorum','roster'])&&g.protocol==='jubilo/002'&&g.epoch===0&&g.quorum===4,'invalid genesis');
  require(canonical(genesis(g.roster))===canonical(g),'invalid roster');
}
export function event(who, network, operation, subject, evidence, status='reported') {
  require(['RECOVER','UNLOCK','CONNECT','TRANSFORM','PROPAGATE','WITHDRAW'].includes(operation),'invalid operation');
  require(hex(subject)&&hex(evidence),'public references must be digests');
  require(['reported','unverified','withdrawn'].includes(status),'invalid status');
  return envelope({type:'jubilo/event/1',network,operation,subject,evidence,status,nonce:randomBytes(32).toString('hex')},who);
}
function validEvent(e,g) {
  const b=e?.body;
  return authentic(e)&&fields(b,['type','network','operation','subject','evidence','status','nonce'])&&b.type==='jubilo/event/1'&&b.network===hash(g)&&
    ['RECOVER','UNLOCK','CONNECT','TRANSFORM','PROPAGATE','WITHDRAW'].includes(b.operation)&&
    ['reported','unverified','withdrawn'].includes(b.status)&&hex(b.subject)&&hex(b.evidence)&&hex(b.nonce);
}
export function block(g, chain, events) {
  require(events.length>0&&events.length<=1000&&events.every(e=>validEvent(e,g)),'bad events');
  return {type:'jubilo/block/1',network:hash(g),height:chain.length+1,previous:chain.length?hash(chain.at(-1).block):hash(g),events};
}
function validateBlock(g, chain, b) {
  require(canonical(block(g,chain,b.events))===canonical(b),'invalid block');
  const ids=[...chain.flatMap(c=>c.block.events),...b.events].map(e=>hash({key:e.key,body:e.body}));
  require(new Set(ids).size===ids.length,'replayed event');
}
// Local sign-once journal, single writer only. Never copy an operator secret to another node.
export function vote(g,chain,b,who,dir) {
  validateChain(g,chain); validateBlock(g,chain,b);
  require(g.roster.some(m=>m.key===who.key),'not admitted');
  mkdirSync(dir,{recursive:true});
  const p=join(dir,hash(g)+'-'+b.height+'.json');
  const v=envelope({type:'jubilo/vote/1',network:hash(g),height:b.height,block:hash(b)},who);
  try {writeFileSync(p,canonical(v),{flag:'wx',mode:0o600,flush:true});}
  catch(e) {if(e.code!=='EEXIST')throw e;const old=JSON.parse(readFileSync(p,'utf8'));require(authentic(old)&&old.key===who.key&&canonical(old.body)===canonical(v.body),'double vote refused');return old;}
  return v;
}
export function validateChain(g,chain) {
  validGenesis(g);
  const accepted=[];
  for(const c of chain) {
    require(fields(c,['block','votes'])&&Array.isArray(c.votes)&&c.votes.length<=5,'invalid certificate');
    validateBlock(g,accepted,c.block);
    const ids=new Set();
    const body={type:'jubilo/vote/1',network:hash(g),height:c.block.height,block:hash(c.block)};
    for(const v of c.votes) {
      require(authentic(v)&&canonical(v.body)===canonical(body)&&g.roster.some(m=>m.key===v.key)&&!ids.has(v.key),'invalid or duplicate vote');
      ids.add(v.key);
    }
    require(ids.size>=g.quorum,'no quorum');accepted.push(c);
  }
  return true;
}
export function restore(bundle, trustedGenesisHash) {
  require(hash(bundle.genesis)===trustedGenesisHash,'untrusted genesis');
  validateChain(bundle.genesis,bundle.chain);
  return structuredClone(bundle);
}
export function publish(bundle, trustedGenesisHash, dir, domain) {
  const b=restore(bundle,trustedGenesisHash);require(domainOK(domain),'bad domain');
  mkdirSync(join(dir,'.well-known'),{recursive:true});
  const put=(path, data)=>{const temp=path+'.tmp';writeFileSync(temp,data);renameSync(temp,path);};
  put(join(dir,'ledger.json'),canonical(b));
  put(join(dir,'.well-known','jubilee.json'),canonical({protocol:'jubilo/002',domain,network:trustedGenesisHash,ledger:'/ledger.json',seed:'/seed.json',mode:'specimen'}));
  put(join(dir,'seed.json'),canonical({genesis:b.genesis,chain:b.chain}));
  put(join(dir,'index.html'),'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Jubilee garden</title><style>body{font:18px system-ui;max-width:42rem;margin:10vh auto;padding:1rem;background:#f3f1e7;color:#23352c}a{color:#245b42}</style><h1>A fallow field, returned to use.</h1><p>Jubilochain experimental public record. No token, payment, or custody. Signed statements are not proof of physical delivery.</p><p>Checkpoint count: '+b.chain.length+'</p><p><a href="ledger.json">Public ledger</a> · <a href="seed.json">Portable seed</a> · <a href=".well-known/jubilee.json">Node manifest</a></p></html>');
}
export async function demo(dir) {
  require(!existsSync(dir),'choose a fresh demo directory');
  mkdirSync(dir,{recursive:true});
  const nodes=Array.from({length:5},identity), g=genesis(nodes), network=hash(g);
  let count=0;
  const check=(name,fn)=>{fn();count++;console.log('PASS '+name);};
  const e=event(nodes[0],network,'UNLOCK',hash('synthetic-fragment'),hash('synthetic-match'),'unverified');
  const b=block(g,[],[e]);
  const v=nodes.slice(0,4).map((n,i)=>vote(g,[],b,n,join(dir,'votes-'+i)));
  const chain=[{block:b,votes:v}], bundle={genesis:g,chain};
  check('four distinct simulated keys certify',()=>assert(validateChain(g,chain)));
  check('three votes refused',()=>assert.throws(()=>validateChain(g,[{block:b,votes:v.slice(0,3)}])));
  check('duplicate vote refused',()=>assert.throws(()=>validateChain(g,[{block:b,votes:[v[0],v[0],v[1],v[2]]}])));
  check('tampered claim refused',()=>{const bad=structuredClone(chain);bad[0].block.events[0].body.operation='RECOVER';assert.throws(()=>validateChain(g,bad));});
  check('outsider vote refused',()=>assert.throws(()=>vote(g,[],b,identity(),join(dir,'outsider'))));
  check('conflicting same-height vote refused after restart',()=>{const other=block(g,[],[event(nodes[1],network,'RECOVER',hash('other'),hash('evidence'))]);assert.throws(()=>vote(g,[],other,nodes[0],join(dir,'votes-0')));});
  check('event replay refused',()=>assert.throws(()=>vote(g,chain,block(g,chain,[e]),nodes[1],join(dir,'votes-1'))));
  check('wrong genesis refused',()=>assert.throws(()=>restore(bundle,'0'.repeat(64))));
  const next=block(g,chain,[event(nodes[1],network,'PROPAGATE',hash('seed'),hash('demo'))]);
  const second={block:next,votes:nodes.slice(1).map((n,i)=>vote(g,chain,next,n,join(dir,'votes-'+(i+1))))};
  const final={genesis:g,chain:[...chain,second]};
  check('founder absent, four survivors certify next block',()=>assert(validateChain(g,final.chain)));
  check('two unavailable operators halt new certificates',()=>assert.throws(()=>validateChain(g,[...chain,{block:next,votes:second.votes.slice(0,3)}])));
  check('all pairs of four-of-five quorums intersect in at least three keys',()=>{const sets=nodes.map((_,i)=>nodes.filter((_,j)=>i!==j).map(n=>n.id));for(const a of sets)for(const b of sets)assert(a.filter(k=>b.includes(k)).length>=3);});
  check('old three-of-five genesis refused',()=>assert.throws(()=>validateChain({...g,quorum:3},[])));
  check('alternate base64 encoding refused',()=>{const bad=structuredClone(b);bad.events[0].signature+='=';assert.throws(()=>validateChain(g,[{block:bad,votes:v}]));});
  for(let i=0;i<5;i++)publish(final,network,join(dir,'garden-'+i),'garden-'+i+'.example');
  check('five gardens restore identical history',()=>{for(let i=0;i<5;i++)assert.deepEqual(restore(JSON.parse(readFileSync(join(dir,'garden-'+i,'seed.json'),'utf8')),network),final);});
  check('cold restore from public seed',()=>assert.deepEqual(restore(JSON.parse(readFileSync(join(dir,'garden-4','seed.json'),'utf8')),network),final));
  const c=challenge('garden.example',nodes[1].key);
  const proof=await domainProof(c,Date.now(),async()=>[[txtValue(c)]]);
  check('DNS adapter fixture explicitly simulated',()=>assert(proof.simulated));
  await assert.rejects(()=>domainProof(c,c.expires,async()=>[[txtValue(c)]]));count++;console.log('PASS expired DNS challenge refused');
  await assert.rejects(()=>domainProof(c,Date.now(),async()=>[['wrong']]));count++;console.log('PASS wrong DNS value refused');
  console.log(count+' checks passed; all operators and DNS responses are simulated. No real donations or domains.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  if(process.argv[2]!=='demo'||!process.argv[3]) throw Error('Usage: node jubilochain.mjs demo NEW_DIRECTORY');
  await demo(process.argv[3]);
}
