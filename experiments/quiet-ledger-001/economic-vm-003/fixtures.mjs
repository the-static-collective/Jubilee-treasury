// Only public synthetic test vectors. No private-input fanout.
import {createHash} from 'node:crypto';
export const domain='jubilee.economic.transfer-effect/v1';
export const fixtures=Object.freeze([
 Object.freeze({id:'affordable',balance:1000,request:300}),
 Object.freeze({id:'overspend',balance:100,request:300})
]);
export function validateCase(c){
 if(!c||Object.keys(c).sort().join(',')!=='balance,id,request'||!fixtures.some(x=>x.id===c.id&&x.balance===c.balance&&x.request===c.request))throw Error('UNAPPROVED_PUBLIC_FIXTURE');
 return c;
}
export function caseDigest(c){validateCase(c);return createHash('sha256').update(JSON.stringify([domain,c.id,c.balance,c.request,'PUBLIC_SYNTHETIC'])).digest('hex');}
export function reference(c){validateCase(c);return c.request<=c.balance?c.request:0;}
export function compare(c,observations){
 validateCase(c);
 const expected=reference(c), required=['javascript','relatte-vm004','zama-fhe-mock'];
 const allowed={'javascript':'local-reference','relatte-vm004':'verified-native-signatures','zama-fhe-mock':'local-mock-observation'};
 const seen=new Set();
 for(const o of observations){
  if(!o||Object.keys(o).sort().join(',')!=='caseDigest,evidenceClass,result,target'||!required.includes(o.target)||seen.has(o.target)||o.caseDigest!==caseDigest(c)||o.evidenceClass!==allowed[o.target]||!Number.isSafeInteger(o.result)||o.result<0||o.result>1000)throw Error('INVALID_OBSERVATION');
  seen.add(o.target);
 }
 const outcome=observations.some(o=>o.result!==expected)?'REFUSE':required.every(t=>seen.has(t))?'SUPPORTS':'UNRESOLVED';
 return {caseId:c.id,caseDigest:caseDigest(c),outcome,observations,authority:'none',settlement:false};
}
