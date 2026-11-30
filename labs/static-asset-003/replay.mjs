import {readFileSync} from 'node:fs';
import {inspectStaticAsset} from '../static-asset-001/register.mjs';
import {reviewHerbarium} from '../static-asset-002/herbarium.mjs';
import {verifyGrafts} from './grafting.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const a=read('../static-asset-001/maddlib.json'),h=read('../static-asset-002/catalog.json'),c=read('./compositions.json');
reviewHerbarium(h,inspectStaticAsset(a));
console.log(JSON.stringify(verifyGrafts(c,a,h),null,2));
