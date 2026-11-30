// Source-pinned synthetic GENESIS review adapter. No transaction gate deployed.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {resolve} from "node:path";
const pins=[
  {
    "key": "lev",
    "repository_full_name": "the-static-collective/trust",
    "ref": "197840c23898b1f3f3cdaa7b858fc873526e8cd9",
    "path": "labs/lev-001/lev.mjs",
    "blob": "7551ee5353b70b7ea65707f510ed21e674108f76",
    "ret": "return {profile};"
  },
  {
    "key": "codex",
    "repository_full_name": "the-static-collective/trust",
    "ref": "197840c23898b1f3f3cdaa7b858fc873526e8cd9",
    "path": "labs/lev-codex-001/codex.mjs",
    "blob": "3f68d68c1e3af2eec73d3f2cef7debd43788a5e1",
    "ret": "return {inventory,expected,reading,buildCodex};"
  },
  {
    "key": "genesis",
    "repository_full_name": "the-static-collective/trust",
    "ref": "197840c23898b1f3f3cdaa7b858fc873526e8cd9",
    "path": "labs/lev-genesis-001/genesis.mjs",
    "blob": "45b15a633fd68b27b41f87dec7eb0678c273821f",
    "ret": "return {genesis,sample,verify};"
  },
  {
    "key": "compiler",
    "repository_full_name": "the-static-collective/trust",
    "ref": "cbff6c4f4feb8dda831e866eab34e380c069feb1",
    "path": "apps/maddlib/compiler.mjs",
    "blob": "38a35abe7d7a7f39f6d2f68cc0758a5f29f09654",
    "ret": "return {fresh,compile};"
  },
  {
    "key": "rules",
    "repository_full_name": "the-static-collective/Jubilee-treasury",
    "ref": "8a4b065cb56b2fd4bc92fdf94b2adfb57cc92d88",
    "path": "labs/constitution-308-001/rules.mjs",
    "blob": "d6d68b17836d53bd9e2a69dc402fa123125c67f7",
    "ret": "return {review308B,fixture};"
  }
];
function cross(e){
 const a=e.codex.buildCodex(e.codex.inventory,e.codex.expected,e.lev.profile,e.codex.reading),g=e.genesis.verify(a,e.compiler),r=e.rules.review308B(e.rules.fixture()),checks=[];
 const ok=(n,v)=>{if(!v)throw Error(n);checks.push(n)};
 ok("formation tests rerun",g.checks.length===12);
 ok("economic subset pass cannot create formation",r.failed.length===0&&!g.receipt.formationAuthorized);
 const s=e.genesis.sample();s.organizers=[{name:"Synthetic adult",address:"Synthetic address",adult:true}];s.office="Synthetic office";s.agentDecision="No agent proposed";s.evidence=Object.fromEntries(Object.keys(s.evidence).map(k=>[k,true]));
 const asserted=e.genesis.genesis(a,e.compiler,s);
 ok("all asserted formation evidence still no operations",!asserted.operationsAuthorized);
 ok("no share issuance from either engine",!asserted.shareIssuanceAuthorized&&!r.shareIssuanceAuthorized);
 ok("no distribution from either engine",!asserted.distributionAuthorized&&!r.distributionAuthorized);
 return {schema:"jubilee-genesis-review/v1",checks,formationTests:g.checks.length,formationGaps:g.receipt.gaps,discussionGaps:g.receipt.maddlib.gaps.length,prioritySections:g.receipt.priority.length,disposition:"HOLD — formation and operational authority not verified",actualEvidenceVerified:false,operationsAuthorized:false,transferAuthorized:false};
}
if(!process.argv[2]||!process.argv[3])throw Error("Usage: node labs/lev-genesis-crossing-001/replay.mjs /trust-lev-worktree /trust-maddlib-worktree");
const e={};for(const p of pins){const file=p.key==="rules"?new URL("../constitution-308-001/rules.mjs",import.meta.url):resolve(process.argv[p.key==="compiler"?3:2],p.path);const b=readFileSync(file);if(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!==p.blob)throw Error("HOLD: pinned source changed "+p.path);const code=b.toString("utf8").replace(/^import .*;\n/m,"").split("\nexport {")[0]+"\n"+p.ret;e[p.key]=p.key==="codex"?new Function("profile",code)(e.lev.profile):new Function(code)();}
console.log(JSON.stringify({pins,...cross(e)},null,2));
