// TRUST-owned LEV consumed by Jubilee; synthetic review only.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {resolve} from "node:path";
const pins={
  "trust": {
    "commit": "a0bddbec2fb0f76c38d95d925d6a1bcf0594e9b3",
    "blob": "7551ee5353b70b7ea65707f510ed21e674108f76",
    "path": "labs/lev-001/lev.mjs"
  },
  "treasury": {
    "commit": "5787d2fd2d3d9f01c7a35a90b1aa3aa732297c7e",
    "blob": "d6d68b17836d53bd9e2a69dc402fa123125c67f7",
    "path": "labs/constitution-308-001/rules.mjs"
  }
};
function load(path,pin,ret){const bytes=readFileSync(path);const blob=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");if(blob!==pin.blob)throw Error("HOLD — source identity changed: "+pin.path);return new Function(bytes.toString("utf8").split("\nexport {")[0]+"\n"+ret)();}
function cross(lev,rules){
 const f=rules.fixture(),r=lev.selfTest(lev.profile,rules.review308B,f),original=rules.verify();
 const receipt=lev.verifyLEV(lev.profile,rules.review308B,f,f);
 const adverse=lev.verifyLEV(lev.profile,rules.review308B,f,{...f,patronAllocated:49999});
 if(receipt.executionAuthorized||adverse.executionAuthorized||!adverse.mismatch.includes("308B.721-subd1")||receipt.rows.length!==11)throw Error("Crossing boundary failed");
 return {schema:"jubilee-lev-crossing/v1",inheritedChecks:original.checks.length,levChecks:r.checks.length,positiveAdversePairs:receipt.rows.length,additionalCrossChecks:3,receipt,adverse:{mismatch:adverse.mismatch,disposition:adverse.disposition},treasuryTransferAuthorized:false,shareIssuanceAuthorized:false};
}
if(!process.argv[2])throw Error("Usage: node labs/lev-crossing-001/replay.mjs /absolute/path/to/trust-worktree");
const lev=load(resolve(process.argv[2],pins.trust.path),pins.trust,"return {profile,verifyLEV,selfTest};");
const rules=load(new URL("../constitution-308-001/rules.mjs",import.meta.url),pins.treasury,"return {review308B,fixture,verify};");
console.log(JSON.stringify({pins,...cross(lev,rules)},null,2));
