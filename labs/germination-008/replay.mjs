// GERMINATION 008 — exact local source adapter; no network, actual customer, or finance actions.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"../..");
const parent="c8be0fccdb4fc1c74bfaa3cf4b3286c012b22c0e";
const specs=[
  {
    "key": "market",
    "path": "labs/open-market-001/index.html",
    "blob": "5c6477d05a8379c89ea31cd3aba4e6dae7ce2f2c",
    "marker": "\nconst $=",
    "ret": "return {cards,route,verify};"
  },
  {
    "key": "portfolio",
    "path": "labs/commons-portfolio-001/index.html",
    "blob": "d3e69ddf9110ae5f091a78e56f60f81c3b368e2d",
    "marker": "\nconst $=",
    "ret": "return {registry,compose,test};"
  },
  {
    "key": "field",
    "path": "labs/field-desk-001/index.html",
    "blob": "8b508cf29700e071c49cddd93f63dbe85ab6b2d7",
    "marker": "\nconst fields=",
    "ret": "return {fieldDesk,deskFixture,deskTest};"
  },
  {
    "key": "capital",
    "path": "labs/capital-desk-001/index.html",
    "blob": "4edfc1e4910a0df45309facc02b828c17017a5f3",
    "marker": "\nconst $=",
    "ret": "return {capitalDesk,capitalFixture,capitalTest};"
  },
  {
    "key": "economy",
    "path": "lab/open-recipe-002.mjs",
    "blob": "3af535562495473230ee1c6a8bbc9653d51d5242",
    "marker": "\nexport {",
    "ret": "return {openRecipeLab,fixture,verify};"
  }
];
function loadEngine(source,spec){
 const body=spec.path.endsWith(".html")?source.split("<script>")[1]?.split("</script>")[0]:source;
 const end=body?.indexOf(spec.marker)??-1;
 if(end<0)throw Error("Pinned adapter boundary absent: "+spec.key);
 // Only exact, operator-controlled pinned source. Never evaluate client input.
 return new Function(body.slice(0,end)+"\n"+spec.ret)();
}
function germinate(engines){
 const {market,portfolio,field,capital,economy}=engines;
 const checks=[];const ok=(label,value)=>{if(!value)throw Error("FAIL "+label);checks.push(label)};
 const parentChecks={market:market.verify(market.cards).length,portfolio:portfolio.test(portfolio.registry).length,field:field.deskTest().checks.length,capital:capital.capitalTest().checks.length,economy:economy.verify().checks.length};
 const candidate={channel:"cooperative",query:"document inventory checksum",sourceFresh:true,scopeReviewed:true,capacityReviewed:true,rightsReviewed:true,channelTermsReviewed:true,economicsReviewed:true,ownerReview:true};
 const discovery=market.route(market.cards,candidate);
 ok("market maps bounded need to existing service",discovery.matches[0]?.id==="open-works-001");
 ok("market draft is not a submission",discovery.disposition==="READY FOR HUMAN DRAFT REVIEW"&&!discovery.submissionAuthorized);
 ok("missing rights halts routing",market.route(market.cards,{...candidate,rightsReviewed:false}).disposition==="HOLD");
 ok("excluded opportunity cannot proceed",market.route(market.cards,{...candidate,excluded:true}).disposition==="EXCLUDED");
 const packet=portfolio.compose(portfolio.registry,["cp-001"],candidate.channel);
 ok("portfolio uses matching file verification exhibit",packet.claims.length===1&&packet.claims[0].id==="cp-001"&&packet.claims[0].limit.length>0);
 ok("portfolio channel matches market channel",packet.channel===candidate.channel);
 ok("portfolio stays draft, no customer references",!packet.submissionAuthorized&&packet.customerReferences.length===0);
 // Synthetic owner/authority/agreement and delivery references supplied explicitly by the fixture, not inferred from routing.
 const events=[];const add=(type,x={})=>events.push({id:"sim-event-"+(events.length+1),case:"sim-case",type,...x});
 add("seek",{need:"sim-need"});add("share",{method:"open-works-001"});add("admit",{authority:"sim-authority",scope:"sim-scope",readiness:"sim-readiness"});add("quote",{variant:"open",amount:15000});
 const before=field.fieldDesk(events);
 ok("quote creates no accepted value or cash",before.totals.acceptedCommitments===0&&before.totals.recordedCash===0);
 add("accept",{agreement:"sim-agreement"});add("payment",{receipt:"sim-advance",amount:5000});
 const interim=field.fieldDesk(events);
 ok("advance stays unaccepted cash",interim.totals.advanceOrUnacceptedCash===5000&&interim.totals.customerAcceptedValue===0);
 add("deliver",{handoff:"sim-handoff",cost:10000});add("witness",{acceptance:"sim-acceptance"});add("invoice",{invoice:"sim-invoice"});
 const outstanding=field.fieldDesk(events);
 ok("unpaid invoice separated from cash",outstanding.totals.unpaidInvoiced===10000&&outstanding.totals.recordedCash===5000);
 add("payment",{receipt:"sim-balance",amount:10000});add("reconcile",{record:"sim-reconciliation"});
 const reconciled=field.fieldDesk(events);
 ok("one fully reconciled synthetic engagement",reconciled.totals.reconciledCount===1&&reconciled.totals.recordedCash===15000&&reconciled.totals.reconciledContribution===5000);
 // Explicit synthetic timing mapping; source events do not contain timestamps. Do not map gross contract value to cash.
 const empty={collections:0,advances:0,directCosts:0,overhead:0,taxReserve:0,advanceRefunds:0,existingDebt:0,equipment:0};
 const scenario={openingCash:0,restrictedCash:0,reserveFloor:0,replacementCost:0,commonsPledged:false,months:[{...empty,advances:interim.totals.recordedCash},{...empty,collections:reconciled.totals.recordedCash-interim.totals.recordedCash,directCosts:reconciled.totals.directCosts}],loan:{principal:0,fee:0,month:0,payments:[0,0]},reviews:{entity:false,contracts:false,books:false,liabilities:false,rights:false,repayment:false,terms:false,owner:false}};
 const cash=capital.capitalDesk(scenario);
 ok("advance not double counted",scenario.months.reduce((a,m)=>a+m.collections+m.advances,0)===reconciled.totals.recordedCash);
 ok("cash bridge agrees with reconciled direct contribution under fixture assumptions",cash.baseline.closingCash===reconciled.totals.reconciledContribution);
 ok("capital stays on hold",cash.disposition.startsWith("HOLD")&&cash.collateralValue===null&&!cash.submissionAuthorized);
 ok("no debt does not create coverage ratio",cash.baseline.coverageProxy===null);
 let stopped=false;try{capital.capitalDesk({...scenario,commonsPledged:true})}catch{stopped=true}ok("commons pledge rejected by original capital engine",stopped);
 const held=field.fieldDesk(events.slice(0,6).concat({id:"sim-hold",case:"sim-case",type:"hold",reason:"sim-scope-review"}));
 ok("held advance not reconciled",held.totals.reconciledCount===0&&held.totals.advanceOrUnacceptedCash===5000);
 return {mode:"synthetic-only",channel:candidate.channel,service:"open-works-001",parentChecks,crossChecks:checks,portfolio:{claims:packet.claims.map(x=>x.id),status:packet.status},financial:{quoteCents:15000,advanceCents:5000,finalPaymentCents:10000,actualCostFixtureCents:10000,reconciledContributionCents:5000,baselineClosingCashCents:cash.baseline.closingCash,downsideClosingCashCents:cash.downside.closingCash},capital:cash.disposition,realCustomer:false,submissionAuthorized:false};
}
const engines={};
for(const s of specs){
 const bytes=readFileSync(resolve(root,s.path));
 const actual=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
 if(actual!==s.blob)throw Error("HOLD: exact parent blob mismatch: "+s.path);
 engines[s.key]=loadEngine(bytes.toString("utf8"),s);
}
console.log(JSON.stringify({parent,...germinate(engines)},null,2));
