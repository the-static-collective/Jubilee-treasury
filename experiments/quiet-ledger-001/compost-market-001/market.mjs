// Synthetic marketplace and parent failure replay; no actual ownership, title or money effects.
import {scenario,simulate} from '../liquidity-005/circulate.mjs';
function market(input,events){
 const req=(v,m)=>{if(!v)throw Error(m)},int=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000;
 req(input.mode==='synthetic-only'&&int(input.quantity)&&int(input.sellerCash)&&int(input.buyerCash)&&typeof input.owner==='string'&&typeof input.buyer==='string'&&input.owner!==input.buyer,'INVALID_FIXTURE');
 let cash={[input.owner]:input.sellerCash,[input.buyer]:input.buyerCash},escrow=0,assayCost=0,proceeds=0,unitsUsed=0,loss=0,assayed=false;
 const lots=new Map(),orders=new Map(),seen=new Set(),journal=[];
 const get=(m,k)=>{req(m.has(k),'UNKNOWN_REFERENCE');return m.get(k)};
 const exact=(e,keys)=>req(e&&Object.keys(e).sort().join(',')===keys.sort().join(','),'UNKNOWN_FIELD');
 const fields={assay:['recoverable','cost','reviewer'],list:['lot','ask','mode'],offer:['order','lot','price'],accept:['order'],deliver:['order'],confirm:['order'],cancel:['order'],reuse:['lot']};
 for(const e of events){
  req(e&&Object.hasOwn(fields,e.type),'UNKNOWN_EVENT');exact(e,['id','type','actor',...fields[e.type]]);
  req(typeof e.id==='string'&&e.id&&!seen.has(e.id),'DUPLICATE_EVENT');seen.add(e.id);
  switch(e.type){
   case 'assay':{
    req(!assayed&&e.actor===input.owner&&typeof e.reviewer==='string'&&e.reviewer!==input.owner&&e.reviewer!==input.buyer&&e.reviewer.length>0&&int(e.recoverable)&&e.recoverable<=input.quantity&&int(e.cost)&&cash[input.owner]>=e.cost,'INVALID_ASSAY');
    assayed=true;cash[input.owner]-=e.cost;assayCost+=e.cost;loss=input.quantity-e.recoverable;
    for(let i=0;i<e.recoverable;i++)lots.set('part-'+i,{owner:input.owner,state:'available',mode:null,ask:null});
    break;
   }
   case 'list':{const l=get(lots,e.lot);req(l.owner===e.actor&&l.state==='available'&&int(e.ask)&&['sale','gift'].includes(e.mode)&&(e.mode==='gift'?e.ask===0:e.ask>0),'INVALID_LISTING');l.state='listed';l.ask=e.ask;l.mode=e.mode;break}
   case 'offer':{const l=get(lots,e.lot);req(e.actor===input.buyer&&l.owner!==e.actor&&l.state==='listed'&&typeof e.order==='string'&&e.order&&!orders.has(e.order)&&int(e.price)&&e.price===l.ask&&cash[e.actor]>=e.price,'INVALID_OFFER');cash[e.actor]-=e.price;escrow+=e.price;l.state='reserved';orders.set(e.order,{lot:e.lot,buyer:e.actor,seller:l.owner,price:e.price,state:'offered'});break}
   case 'accept':{const o=get(orders,e.order);req(o.seller===e.actor&&o.state==='offered','OWNER_ACCEPTANCE_REQUIRED');o.state='accepted';break}
   case 'deliver':{const o=get(orders,e.order);req(o.seller===e.actor&&o.state==='accepted','DELIVERY_NOT_AUTHORIZED');o.state='reported';break}
   case 'confirm':{const o=get(orders,e.order),l=get(lots,o.lot);req(o.buyer===e.actor&&o.state==='reported'&&l.state==='reserved','RECIPIENT_CONFIRMATION_REQUIRED');o.state='completed';l.state='transferred';l.owner=o.buyer;escrow-=o.price;cash[o.seller]+=o.price;proceeds+=o.price;break}
   case 'cancel':{const o=get(orders,e.order),l=get(lots,o.lot);req([o.seller,o.buyer].includes(e.actor)&&['offered','accepted'].includes(o.state),'DISPUTE_REVIEW_REQUIRED');o.state='canceled';cash[o.buyer]+=o.price;escrow-=o.price;l.state='listed';break}
   case 'reuse':{const l=get(lots,e.lot);req(l.owner===e.actor&&['available','transferred'].includes(l.state),'PART_NOT_AVAILABLE');l.state='used';unitsUsed++;break}
  }
  req(cash[input.owner]>=0&&cash[input.buyer]>=0&&escrow>=0&&cash[input.owner]+cash[input.buyer]+escrow+assayCost===input.sellerCash+input.buyerCash,'CASH_CONSERVATION');
  req(escrow===[...orders.values()].filter(o=>['offered','accepted','reported'].includes(o.state)).reduce((s,o)=>s+o.price,0),'ESCROW_CONSERVATION');
  req(!assayed||lots.size+loss===input.quantity,'PART_CONSERVATION');
  journal.push({...e});
 }
 return {cash,escrow,assayCost,proceeds,netSellerCash:cash[input.owner]-input.sellerCash,unitsUsed,loss,unassayed:assayed?0:input.quantity,lots:[...lots],orders:[...orders],journal,authority:'none',realSettlement:false,financialBacking:0};
}
function specimen(seed,shock){
 const w=scenario(seed,shock),r=simulate(w,'F'),failed=r.journal.filter(e=>e.type==='ASSAY'&&e.success===false);
 if(!failed.length)return null;
 const a=failed[0],launch=r.journal.find(e=>e.type==='CULTIVATE'&&e.id===a.id),recipe=w.recipes.find(x=>a.id.startsWith(x.id+':'));
 if(!launch||!recipe)throw Error('MISSING_PARENT');
 const input={mode:'synthetic-only',quantity:recipe.quantity,sellerCash:r.reserve.cultivation,buyerCash:1200,owner:'project-owner',buyer:'parts-buyer'};
 // Counterfactual assay, demand, prices are authored, not inferred from failure.
 const recoverable=(seed%4),cost=40,ask=80+(seed%5)*25,hasBuyer=seed%3!==0;
 const events=[];const add=(type,actor,fields)=>events.push({id:'e-'+events.length,type,actor,...fields});
 if(input.sellerCash>=cost){
  add('assay',input.owner,{recoverable:Math.min(input.quantity,recoverable),cost,reviewer:'fixture-inspector'});
  for(let i=0;i<Math.min(input.quantity,recoverable);i++){
   const lot='part-'+i,order='order-'+i;
   if(hasBuyer){add('list',input.owner,{lot,ask,mode:'sale'});add('offer',input.buyer,{order,lot,price:ask});add('accept',input.owner,{order});add('deliver',input.owner,{order});add('confirm',input.buyer,{order});if(i===0)add('reuse',input.buyer,{lot});}
   else if(i===0)add('reuse',input.owner,{lot});
  }
 }
 const result=market(input,events);
 return {seed,shock,parent:{id:a.id,failedDay:a.day,cost:launch.cost,wages:launch.wages,material:recipe.material,quantity:recipe.quantity},assumption:{recoverable,cost,ask,hasBuyer,buyerCash:input.buyerCash},result};
}
function verify(){
 let checks=0;const ok=(v,m)=>{if(!v)throw Error(m);checks++},reject=(f,m)=>{let r=false;try{f()}catch{r=true}ok(r,m)};
 const input={mode:'synthetic-only',quantity:3,sellerCash:100,buyerCash:200,owner:'owner',buyer:'buyer'};
 const assay={id:'a',type:'assay',actor:'owner',reviewer:'inspector',recoverable:2,cost:40};
 const listing={id:'l',type:'list',actor:'owner',lot:'part-0',ask:100,mode:'sale'};
 const offer={id:'o',type:'offer',actor:'buyer',order:'order',lot:'part-0',price:100};
 const accept={id:'y',type:'accept',actor:'owner',order:'order'},deliver={id:'d',type:'deliver',actor:'owner',order:'order'},confirm={id:'c',type:'confirm',actor:'buyer',order:'order'};
 const base=[assay,listing,offer,accept,deliver,confirm],r=market(input,base);
 ok(r.proceeds===100&&r.netSellerCash===60&&r.loss===1,'sale and costs');ok(r.financialBacking===0&&!r.realSettlement,'parts not money');ok(r.lots[0][1].owner==='buyer','confirmed transfer');
 ok(market(input,base.slice(0,5)).escrow===100,'delivery not settlement');
 reject(()=>market(input,[assay,listing,offer,confirm]),'no premature confirmation');
 reject(()=>market(input,[assay,listing,offer,{...offer,id:'duplicate',order:'second'}]),'double reservation');
 reject(()=>market(input,[{...assay,recoverable:4}]),'no material creation');
 reject(()=>market(input,[{...assay,reviewer:'owner'}]),'no self assay');
 reject(()=>market(input,[assay,{...listing,actor:'buyer'}]),'owner only');
 reject(()=>market({...input,buyerCash:99},[assay,listing,offer]),'no unbacked bid');
 reject(()=>market(input,[...base,confirm]),'replay rejected');
 reject(()=>market(input,[...base.slice(0,5),{id:'cancel',type:'cancel',actor:'buyer',order:'order'}]),'post delivery dispute hold');
 const canceled=market(input,[...base.slice(0,4),{id:'cancel',type:'cancel',actor:'buyer',order:'order'}]);ok(canceled.escrow===0&&canceled.cash.buyer===200&&canceled.lots[0][1].state==='listed','cancel releases both');
 ok(market(input,[assay,{id:'reuse',type:'reuse',actor:'owner',lot:'part-0'}]).unitsUsed===1,'reuse separate from cash');
 ok(market(input,[{...assay,recoverable:0}]).netSellerCash===-40,'negative recovery retained');
 const gift=market(input,[assay,{...listing,ask:0,mode:'gift'},{...offer,price:0},accept,deliver,confirm]);ok(gift.proceeds===0&&gift.lots[0][1].owner==='buyer','gift no invented money');
 const rows=[];for(const shock of ['normal','correlated','prolonged','merchant-refusal','redemption-outage','redemption-run','credit-default','failed-generation'])for(let seed=40000;seed<40048;seed++){const row=specimen(seed,shock);if(row)rows.push(row)}
 const summary={failedProjects:rows.length,assayed:rows.filter(x=>x.result.unassayed===0).length,unitsRecovered:rows.reduce((s,x)=>s+x.result.lots.length,0),unitsSold:rows.reduce((s,x)=>s+x.result.orders.filter(([,o])=>o.state==='completed').length,0),unitsReused:rows.reduce((s,x)=>s+x.result.unitsUsed,0),grossProceeds:rows.reduce((s,x)=>s+x.result.proceeds,0),assayCosts:rows.reduce((s,x)=>s+x.result.assayCost,0),netSellerCash:rows.reduce((s,x)=>s+x.result.netSellerCash,0),negativeRecovery:rows.filter(x=>x.result.netSellerCash<0).length,originalProjectCosts:rows.reduce((s,x)=>s+x.parent.cost+x.parent.wages,0)};
 ok(rows.length===124,'actual failed parent journal count');ok(summary.netSellerCash===summary.grossProceeds-summary.assayCosts,'recovery net');ok(summary.negativeRecovery>0,'failed salvage preserved');
 return {checks,summary,rows};
}
export {market,specimen,verify};
