// Pinned synthetic CODEX crossing; reviewed sources only, no authority.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {resolve} from "node:path";
const pins=[
  {
    "key": "lev",
    "repository_full_name": "the-static-collective/trust",
    "ref": "374c26a1fa3c1400d9fd86ec069cb1d9387def09",
    "path": "labs/lev-001/lev.mjs",
    "blob": "7551ee5353b70b7ea65707f510ed21e674108f76",
    "ret": "return {profile,verifyLEV};"
  },
  {
    "key": "codex",
    "repository_full_name": "the-static-collective/trust",
    "ref": "374c26a1fa3c1400d9fd86ec069cb1d9387def09",
    "path": "labs/lev-codex-001/codex.mjs",
    "blob": "3f68d68c1e3af2eec73d3f2cef7debd43788a5e1",
    "ret": "return {inventory,expected,reading,buildCodex,queue};"
  },
  {
    "key": "rules",
    "repository_full_name": "the-static-collective/Jubilee-treasury",
    "ref": "dfe850631a4ddeb7abd3a2508927ecdbbb6b2bbe",
    "path": "labs/constitution-308-001/rules.mjs",
    "blob": "d6d68b17836d53bd9e2a69dc402fa123125c67f7",
    "ret": "return {review308B,fixture};"
  }
];
function cross({lev,codex,rules}){
 const atlas=codex.buildCodex(codex.inventory,codex.expected,lev.profile,codex.reading),q=codex.queue(atlas);
 const review=lev.verifyLEV(lev.profile,rules.review308B,rules.fixture(),rules.fixture());
 const mapped=atlas.rows.flatMap(x=>x.logicRefs),statutory=review.rows.filter(x=>x.kind==="statutory-subset").map(x=>x.id);
 if(mapped.length!==statutory.length||statutory.some(id=>!mapped.includes(id)))throw Error("Coverage correspondence failure");
 if(q.length!==87||q.some(x=>x.activationAuthorized)||atlas.executionAuthorized||review.executionAuthorized)throw Error("Authority boundary failure");
 return {schema:"jubilee-codex-review/v1",tally:atlas.tally,openReviewCount:q.length,matchedStatutoryPredicates:mapped.length,reviewTopics:q.filter(x=>["308B.215","308B.241","308B.245","308B.601","308B.721","308B.725"].includes(x.section)),disposition:"HOLD — incomplete legal and documentary coverage",executionAuthorized:false,legalComplianceCertified:false};
}
if(!process.argv[2])throw Error("Usage: node labs/lev-codex-crossing-001/replay.mjs /absolute/path/to/trust-worktree");
const loaded={};
for(const p of pins){const path=p.key==="rules"?new URL("../constitution-308-001/rules.mjs",import.meta.url):resolve(process.argv[2],p.path);const bytes=readFileSync(path);if(createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex")!==p.blob)throw Error("HOLD: pinned source changed "+p.path);loaded[p.key]=new Function(bytes.toString("utf8").replace(/^import .*;\n/m,"").split("\nexport {")[0]+"\n"+p.ret)();}
console.log(JSON.stringify({pins,...cross(loaded)},null,2));
