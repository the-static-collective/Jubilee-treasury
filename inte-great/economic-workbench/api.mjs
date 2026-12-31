import {catalog,call,workflow,verify,examples} from './engine.mjs';
import {workspace} from './workspace.mjs';
const schema=(properties={},required=[])=>({type:'object',properties,required,additionalProperties:false});
export const extraTools=[
 {name:'workbench_catalog',description:'Discover economic instruments, source coordinates and unresolved organs.',inputSchema:schema()},
 {name:'workbench_examples',description:'Retrieve runnable workflow examples.',inputSchema:schema()},
 {name:'workbench_workflow',description:'Compose 1–8 native instrument steps using prior result references.',inputSchema:schema({steps:{type:'array',items:{type:'object'}}},['steps'])},
 {name:'workbench_verify',description:'Check receipt content integrity, not truth or authority.',inputSchema:schema({receipt:{type:'object'}},['receipt'])},
 {name:'workbench_run_saved',description:'Run an explicitly selected saved synthetic workflow; never autosaves or grants authority.',inputSchema:schema({id:{type:'string'}},['id'])},
 {name:'workspace_list',description:'List saved local synthetic scenarios and receipts.',inputSchema:schema()},
 {name:'workspace_read',description:'Read and verify a local workspace record.',inputSchema:schema({id:{type:'string'}},['id'])},
 {name:'workspace_save',description:'Explicitly save a synthetic scenario or receipt to configured local workspace. No external effects.',inputSchema:schema({kind:{type:'string',enum:['scenario','receipt']},value:{type:'object'},title:{type:'string'}},['kind','value'])}
];
export function toolList(){return [...catalog().instruments,...extraTools].map(({name,description,inputSchema})=>({name,description,inputSchema}));}
export async function dispatch(name,args={}){
 if(!args||typeof args!=='object'||Array.isArray(args))throw Error('Object arguments required');
 const t=extraTools.find(x=>x.name===name);
 if(t){for(const k of Object.keys(args))if(!Object.hasOwn(t.inputSchema.properties,k))throw Error('Unexpected argument: '+k);for(const k of t.inputSchema.required??[])if(!Object.hasOwn(args,k))throw Error('Missing argument: '+k);}
 switch(name){
 case 'workbench_catalog':return catalog();
 case 'workbench_examples':return examples;
 case 'workbench_workflow':return workflow(args);
 case 'workbench_verify':return {valid:verify(args.receipt)};
 case 'workbench_run_saved':{const r=workspace().read(args.id);if(r.body.kind!=='scenario')throw Error('Expected saved scenario');return workflow(r.body.value);}
 case 'workspace_list':return workspace().list();
 case 'workspace_read':return workspace().read(args.id);
 case 'workspace_save':return workspace().save(args.kind,args.value,args.title);
 default:return call(name,args);
 }
}
