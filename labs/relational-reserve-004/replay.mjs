import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {verify} from "./cycle.mjs";
const specs=[["rhizome","f5489b3e0cd31c136d4c1f1c813d9c4a610dea2b","labs/rhizome-shares-001/registers.mjs","c2dc2e3044925692b000ea5507475991d3833a70","return {rhizome};"],["metabolism","f5489b3e0cd31c136d4c1f1c813d9c4a610dea2b","labs/metabolism-001/allocation.mjs","2edf71d72fe9ee4f82c3019add5506df2eccd280","return {allocate,fixture};"],["deal","8ee03d5d2bc48821758df32b5cca08c1685f5497","labs/penny-puddle-007/dealweaver.mjs","ea6df053b4503605b05ab59c4a97d31de5070ca0","return {composeMutualDeals};"]];
const engines={};
// Mount a separate checkout of exact donor PR #33; do not copy donor into production.
if(!process.argv[2])throw Error("Usage: node labs/relational-reserve-004/replay.mjs /path/to/dealweaver-checkout");
for(const [k,ref,path,sha,ret] of specs){const url=k==="deal"?process.argv[2]+"/"+path:new URL("../../"+path,import.meta.url);const b=readFileSync(url);if(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!==sha)throw Error("HOLD: source changed "+path);engines[k]=new Function(b.toString("utf8").split("\nexport {")[0].replace(/^export /gm,"")+"\n"+ret)();}
console.log(JSON.stringify(verify(engines),null,2));
