// 308 CONSTITUTION 001 — partial conservative rule profile, no legal certification.
function review308B(p){
 const exact=(o,k)=>{if(!o||Object.keys(o).length!==k.length||k.some(x=>!Object.hasOwn(o,x)))throw Error("Unknown or missing fields")};
 const int=(x,max=100000000)=>{if(!Number.isSafeInteger(x)||x<0||x>max)throw Error("Invalid bounded integer");return x};
 const keys=["members","directors","patronBoardBps","patronVoteBps","patronProfitRightsBps","patronDistributionRightsBps","nonpatronAuthorizedInArticles","founderOwnershipBps","founderCompensationBps","annualProfit","patronAllocated","annualDistributions","patronDistributions","patronEquityDividends","patronCapitalReserve","patronOtherReserve","cooperativePromotionReserve","patronageDistribution","review"];
 exact(p,keys);
 for(const k of keys.filter(k=>k!=="review"&&k!=="nonpatronAuthorizedInArticles"))int(p[k],k.endsWith("Bps")?10000:100000000);
 if(typeof p.nonpatronAuthorizedInArticles!=="boolean")throw Error("Expected articles authorization assertion");
 const reviewKeys=["articlesFiled","bylawsAdopted","memberClassesReviewed","boardElectionReviewed","patronageBasisReviewed","reserveAuthorityReviewed","accountingReviewed","taxAndSecuritiesReviewed","compensationReviewed","counselReviewed"];
 exact(p.review,reviewKeys);if(reviewKeys.some(k=>typeof p.review[k]!=="boolean"))throw Error("Invalid review assertion");
 const checks=[];const check=(rule,pass,why)=>checks.push({rule,pass,why});
 check("308B.405",p.members>0&&p.directors>=(p.members<=50?3:5),"Minimum directors; smaller-board option requires articles/bylaws");
 check("308B.411",p.patronBoardBps>=5000,"Conservative general-matters patron-elected board voting share");
 check("308B.545",p.patronVoteBps>5000,"Default majority patron voting profile; reduced-vote exceptions not supported");
 check("308B.601-subd3",p.patronProfitRightsBps>=6000&&p.patronDistributionRightsBps>=6000,"Default collective patron financial rights, separately from actual annual allocations");
 check("308B.601-subd5",p.nonpatronAuthorizedInArticles||(p.patronProfitRightsBps===10000&&p.patronDistributionRightsBps===10000&&p.patronVoteBps===10000),"Nonpatron interests require articles authorization");
 check("308B.721-subd1",p.patronAllocated<=p.annualProfit&&p.patronAllocated*2>=p.annualProfit,"Default collective annual patron profit allocation minimum");
 check("308B.721-subd2",p.patronDistributions<=p.annualDistributions&&p.patronDistributions*2>=p.annualDistributions,"Default collective annual patron distributions minimum");
 check("308B.725-subd2",p.cooperativePromotionReserve*20<=p.annualProfit,"Promotion reserve ceiling; fixture assumes annual profit equals statutory annual net income");
 check("308B.725-subd3",p.patronAllocated===p.patronEquityDividends+p.patronCapitalReserve+p.patronOtherReserve+p.cooperativePromotionReserve+p.patronageDistribution,"Positive-income patron allocation fully accounted for in dividends, reserves and patronage");
 check("annual-patron-distribution-model",p.patronDistributions===p.patronEquityDividends+p.patronageDistribution,"Simplified same-year model; no carryovers, losses or redemptions");
 check("founder-policy",p.founderCompensationBps===1000&&p.founderOwnershipBps===1000,"Preserve proposed separate 10% compensation and 10% ownership targets; actual rights/mandatory wages require review");
 const missing=reviewKeys.filter(k=>!p.review[k]);
 return {profile:"MN-308B-2026-default-conservative-synthetic",checks,failed:checks.filter(x=>!x.pass).map(x=>x.rule),missing,reviewStatus:checks.every(x=>x.pass)?"ENCODED SUBSET MATCH — professional review only":"HOLD — modeled constraint mismatch",formationAuthorized:false,distributionAuthorized:false,shareIssuanceAuthorized:false};
}

function fixture(){return {members:4,directors:3,patronBoardBps:6667,patronVoteBps:10000,patronProfitRightsBps:9000,patronDistributionRightsBps:9000,nonpatronAuthorizedInArticles:true,founderOwnershipBps:1000,founderCompensationBps:1000,annualProfit:100000,patronAllocated:90000,annualDistributions:30000,patronDistributions:27000,patronEquityDividends:0,patronCapitalReserve:50000,patronOtherReserve:10000,cooperativePromotionReserve:3000,patronageDistribution:27000,review:{articlesFiled:false,bylawsAdopted:false,memberClassesReviewed:false,boardElectionReviewed:false,patronageBasisReviewed:false,reserveAuthorityReviewed:false,accountingReviewed:false,taxAndSecuritiesReviewed:false,compensationReviewed:false,counselReviewed:false}}}

function verify(){
 const f=fixture(),r=review308B(f),checks=[];const ok=(n,v)=>{if(!v)throw Error(n);checks.push(n)},bad=(k,v,rule)=>ok(rule,review308B({...f,[k]:v}).failed.includes(rule));
 ok("default example satisfies encoded subset",r.failed.length===0);
 bad("directors",2,"308B.405");bad("members",51,"308B.405");bad("patronBoardBps",4999,"308B.411");bad("patronVoteBps",5000,"308B.545");bad("patronProfitRightsBps",5999,"308B.601-subd3");bad("patronDistributionRightsBps",5999,"308B.601-subd3");bad("nonpatronAuthorizedInArticles",false,"308B.601-subd5");bad("patronAllocated",49999,"308B.721-subd1");bad("patronDistributions",14999,"308B.721-subd2");bad("cooperativePromotionReserve",5001,"308B.725-subd2");bad("patronCapitalReserve",50001,"308B.725-subd3");bad("patronageDistribution",26999,"annual-patron-distribution-model");bad("founderCompensationBps",1500,"founder-policy");
 ok("exact 60% financial rights supported",!review308B({...f,patronProfitRightsBps:6000,patronDistributionRightsBps:6000}).failed.includes("308B.601-subd3"));
 ok("no legal authorization even if all reviews asserted",!review308B({...f,review:Object.fromEntries(Object.keys(f.review).map(k=>[k,true]))}).distributionAuthorized);
 ok("all review evidence missing",r.missing.length===10);
 ok("no legal issuance",!r.shareIssuanceAuthorized&&!r.formationAuthorized);
 let rejected=false;try{review308B({...f,annualProfit:-1})}catch{rejected=true}ok("loss unsupported fail closed",rejected);
 return {checks,receipt:r};
}
export {review308B,fixture,verify};
console.log(JSON.stringify(verify(),null,2));
