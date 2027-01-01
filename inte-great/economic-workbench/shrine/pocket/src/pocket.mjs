// Pocket Shrine: bounded portable descendant grammar. The native GRAFT compiler is injected.
export const ROOT='22de64e012d55f9fe67668ef91de88731607018cdeecbf0c2bab2f35f7d2e896';
export const PIN='b89f737490cea77869e18b85602b33f06a4e51c9';
export const MATERIALS=['timber','reclaimed-timber','cedar-offcut','clean-offcut','salvaged-plank'];
export const PLATFORMS=['browser','android','windows','macos','linux'];
const need=(x,m)=>{if(!x)throw Error(m)},copy=x=>JSON.parse(JSON.stringify(x));
export function canonical(x,d=0){
 need(d<=40,'Nesting limit');if(x===null||['string','boolean'].includes(typeof x)||typeof x==='number'&&Number.isFinite(x))return JSON.stringify(x);
 if(Array.isArray(x))return '['+x.map(v=>canonical(v,d+1)).join(',')+']';
 need(x&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype,'JSON values only');
 return '{'+Object.keys(x).sort().map(k=>{need(!['__proto__','constructor','prototype'].includes(k),'Unsafe key');return JSON.stringify(k)+':'+canonical(x[k],d+1)}).join(',')+'}';
}
export function pocket({root,compile,hash}){
 const digest=async v=>'sha256:'+await hash(canonical(v));
 const base=root.transfer.entries[0].receipt;
 function input(material){need(MATERIALS.includes(material),'Unknown material variation');let a=copy(base.input);
  a.fixture.inventory.find(x=>x.id==='lot-timber').resource=material;
  a.fixture.recipes.find(x=>x.id==='first-bench').inputs.find(x=>x.resource==='timber').resource=material;
  return a;
 }
 async function boot(){
  need(await hash(canonical(root))===ROOT,'Original root digest mismatch');need(base.receiptId===root.planReceiptId,'Root receipt mismatch');
  let r=compile(base.input.fixture,{maxDepth:base.input.maxDepth,maxNodes:base.input.maxNodes});
  need(canonical(r)===canonical(base.result),'Native root plan did not reproduce');return r;
 }
 async function build(parent,material,target,generation){
  need(MATERIALS.includes(material)&&material!==parent.material,'Choose a different known material');need(PLATFORMS.includes(target),'Unsupported target');
  const a=input(material),plan=compile(a.fixture,{maxDepth:a.maxDepth,maxNodes:a.maxNodes});
  need(plan.search.completeWithinBounds&&plan.result.goalIds.includes('existing-care')&&plan.result.goalIds.includes('bench-goal'),'Required care and bench goals not covered');
  const body={schema:'jubilee.pocket-shrine.descendant/v1',rootDigest:ROOT,parentId:parent.id,generation,material,target,inputDigest:await digest(a),planDigest:await digest(plan),goals:plan.result.goalIds,sourcePin:PIN,mode:'SYNTHETIC_RESEARCH',authority:'none',disposition:'HOLD',actualFundsMoved:0,actualCurrencyIssued:0,actualPhysicalOutput:0};
  return {...body,id:await digest(body)};
 }
 const genesis={id:'sha256:'+ROOT,material:'timber'};
 async function validate(seed){
  await boot();
  need(seed&&Object.keys(seed).sort().join(',')==='chain,rootDigest,schema'&&seed.schema==='jubilee.pocket-shrine.seed/v1'&&seed.rootDigest===ROOT&&Array.isArray(seed.chain)&&seed.chain.length<=12&&canonical(seed).length<=60000,'Invalid portable seed');
  let parent=genesis;
  for(let i=0;i<seed.chain.length;i++){let x=seed.chain[i],expected=await build(parent,x.material,x.target,i+1);need(canonical(x)===canonical(expected),'Descendant reconstruction mismatch at '+(i+1));parent=expected;}
  return parent;
 }
 const fresh=()=>({schema:'jubilee.pocket-shrine.seed/v1',rootDigest:ROOT,chain:[]});
 async function descend(seed,material,target){let p=await validate(seed);need(seed.chain.length<12,'Generation bound reached');let child=await build(p,material,target,seed.chain.length+1);return {...copy(seed),chain:[...copy(seed.chain),child]};}
 function plan(material){let a=input(material);return compile(a.fixture,{maxDepth:a.maxDepth,maxNodes:a.maxNodes});}
 return {fresh,boot,validate,descend,input,plan};
}
