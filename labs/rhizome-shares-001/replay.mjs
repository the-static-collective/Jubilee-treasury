import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {verify} from "./registers.mjs";
const bytes=readFileSync(new URL("../metabolism-001/allocation.mjs",import.meta.url));
const blob=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
if(blob!=="2edf71d72fe9ee4f82c3019add5506df2eccd280")throw Error("HOLD: parent allocation source changed");
const parent=await import("../metabolism-001/allocation.mjs");
console.log(JSON.stringify(verify(parent.allocate(parent.fixture())),null,2));
