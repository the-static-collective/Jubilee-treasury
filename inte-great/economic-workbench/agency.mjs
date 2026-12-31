import {createHash} from 'node:crypto';
import {canonical,call} from './engine.mjs';
import {readHome,navigateHome,updateHome} from './home.mjs';
import {workspace} from './workspace.mjs';
const hash=x=>'sha256:'+createHash('sha256').update(canonical(x)).digest('hex');
const need=(v,m)=>{if(!v)throw Error(m);};
const allowed=new Set(['puddle_plan','penny_rehearse','concord_plan','production_plan','production_harvest','capability_brief','nursery_rehearse']);
export async function prepare({recordId,projectId,goal,additionalTypes=[],maxDepth=5},tools,store=workspace()){
 const h=readHome(recordId,store),project=h.home.state.projects.find(p=>p.id===projectId);
 need(project&&['idea','active','held'].includes(project.status),'Select an open participant project');
 const navigation=await navigateHome({recordId,goal,additionalTypes,maxDepth},tools,store);
 const choices=navigation.route.routes.flatMap(r=>r.steps.slice(0,1)).filter(e=>allowed.has(e.tool));
 const body={schema:'jubilee.agency.plan/v1',mode:'SYNTHETIC_RESEARCH',authority:'none',recordId,projectId,projectGoal:project.goal,goal,additionalTypes,maxDepth,navigation,choices:[...new Map(choices.map(e=>[e.id,e])).values()],disposition:'HOLD',automaticExecution:false};
 return {...body,planId:hash(body)};
}
export async function takeStep({plan,edgeId,args,confirm},tools,store=workspace()){
 need(confirm===true,'Explicit local research step confirmation required');
 need(plan&&typeof plan==='object','Expected prepared plan');
 const fresh=await prepare({recordId:plan.recordId,projectId:plan.projectId,goal:plan.goal,additionalTypes:plan.additionalTypes,maxDepth:plan.maxDepth},tools,store);
 need(canonical(plan)===canonical(fresh),'Plan changed or no longer matches source revision');
 const edge=fresh.choices.find(e=>e.id===edgeId);
 need(edge&&allowed.has(edge.tool),'Step is not an offered read-only research instrument');
 need(args&&typeof args==='object'&&!Array.isArray(args),'Explicit bound arguments required');
 const receipt=await call(edge.tool,args);
 const saved=store.save('receipt',receipt,'Agency '+edge.id);
 const short=receipt.receiptId.slice(7,39),kind=receipt.status==='COMPUTED'?'harvest':'discovery';
 const next=await updateHome({recordId:plan.recordId,events:[{id:'agency-'+short,kind,op:'put',entry:{id:'result-'+short,label:edge.tool+' / '+receipt.status,recordId:saved.id}}]},store);
 return {schema:'jubilee.agency.step/v1',planId:fresh.planId,edgeId,sourceHome:plan.recordId,descendantHome:next.id,receiptRecordId:saved.id,receipt,authority:'none',projectCompletionInferred:false,actualCurrencyIssued:0,automaticContinuation:false};
}
