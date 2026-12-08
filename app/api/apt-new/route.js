import { unstable_cache } from 'next/cache';
import { govtGet } from '../../../lib/apt-openapi.mjs';
import { loadLiveFeed } from '../../../lib/apt-feed.mjs';
import { limitRequest } from '../../../lib/apt-request.mjs';
import { DISTRICTS, seedMatches, liveMatches, listMatches, verifiedBasic, mergeCandidates } from '../../../lib/apt-new.mjs';
export const maxDuration=60;
export const preferredRegion='icn1';
const list=unstable_cache(async sgg=>{
 const out=[];for(let page=1;page<=3;page++){
  const r=await govtGet('/1613000/AptListService4/getSigunguAptList4',{sigunguCode:sgg,numOfRows:3000,pageNo:page,dataType:'JSON'},6500);
  out.push(...r.items);if(out.length>=r.total||r.items.length<3000)return out;
 }throw Error('Incomplete K-apt list');
},['apt-new-district-v1'],{revalidate:86400});
const basic=unstable_cache(async code=>{
 const r=await govtGet('/1613000/AptBasisInfoServiceV5/getAphusBassInfoV5',{kaptCode:code,dataType:'JSON'},6500);
 if(!r.items[0])throw Error('Missing K-apt basic');return r.items[0];
},['apt-new-basic-v1'],{revalidate:86400});
async function batch(items,fn,deadline,concurrency=10){
 const out=[];let i=0,partial=false;
 await Promise.all(Array.from({length:Math.min(concurrency,items.length)},async()=>{
  while(i<items.length&&Date.now()<deadline){const item=items[i++];try{out.push(...await fn(item));}catch{partial=true;}}
 }));
 return {out,partial:partial||i<items.length};
}
export async function GET(req){
 const limited=limitRequest(req,'new-complex',12);if(limited)return limited;
 const q=(new URL(req.url).searchParams.get('q')||'').trim();
 if(q.length<3||q.length>80)return Response.json({results:[],partial:false},{status:400});
 const seeds=seedMatches(q);
 // The documented launch inventory remains searchable even before K-apt registers it.
 // Avoid a national fan-out for a known exact seed; never fabricate a current price.
 if(seeds.some(s=>q.replace(/\s/g,'').includes('메디알레')||s.aliases.includes(q.replace(/\s/g,''))))return Response.json({results:seeds,partial:false},{headers:{'Cache-Control':'public, max-age=60, s-maxage=300'}});
 const start=Date.now();
 let live=[],partial=false;
 const liveJob=loadLiveFeed(true).then(f=>{live=liveMatches(f,q);}).catch(()=>{partial=true;});
 // Registry discovery and existing price lookup run concurrently, off the main loading path.
 const found=await batch(DISTRICTS,async sgg=>listMatches(await list(sgg),sgg,q),start+28000,12);
 await liveJob;
 partial||=found.partial;
 const unique=[...new Map(found.out.map(x=>[x.code,x])).values()];
 const details=await batch(unique.slice(0,30),async c=>[verifiedBasic(c,await basic(c.code),live)],start+42000,8);
 partial||=details.partial||unique.length>30;
 return Response.json({results:mergeCandidates([...details.out,...seeds]).slice(0,15),partial},{headers:{'Cache-Control':partial?'no-store':'public, max-age=60, s-maxage=300'}});
}
