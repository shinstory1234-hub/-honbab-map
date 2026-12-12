// Unranked discovery is deliberately separate from the evaluated universe.
import { nameKey } from './apt-openapi.mjs';
export const DISTRICTS = '11110 11140 11170 11200 11215 11230 11260 11290 11305 11320 11350 11380 11410 11440 11470 11500 11530 11545 11560 11590 11620 11650 11680 11710 11740 28110 28125 28140 28155 28177 28185 28200 28237 28245 28260 28275 28290 41111 41113 41115 41117 41131 41133 41135 41150 41171 41173 41190 41192 41194 41196 41210 41220 41271 41273 41281 41285 41287 41290 41310 41360 41370 41390 41410 41430 41450 41461 41463 41465 41480 41570 41590 41591 41593 41595 41597 41610 41630'.split(' ');
export const SEEDS = [{name:'힐스테이트 메디알레',sgg:'11380',dong:'대조동',area:'서울 은평구 대조동',units:2451,year:2026,source:'2026년 11월 입주단지 보도',sourceUrl:'https://realty.chosun.com/site/data/html_dir/2026/11/16/2026111602280.html',aliases:['대조1구역','대조1재개발']},{name:'철산자이 더 헤리티지',sgg:'41210',dong:'철산동',area:'경기 광명시 철산동',units:3804,year:2025,source:'공동주택 단지정보 및 국토교통부 분양권·입주권 실거래 자료',sourceUrl:'https://heyzip.kr/building/4121010200102350000',aliases:['철산자이','철산자이더헤리티지','철산주공8·9단지'],rights:[{area:84.99,price:201000,date:'2026-11-02',sourceUrl:'https://www.jipfeed.com/complex/%EC%B2%A0%EC%82%B0%EC%9E%90%EC%9D%B4-%EB%8D%94-%ED%97%A4%EB%A6%AC%ED%8B%B0%EC%A7%80-%EC%B2%A0%EC%82%B0%EB%8F%99-5940ad7c-3b30-47aa-98a9-cd9651613159'},{area:114.988,price:248000,date:'2026-11-10',sourceUrl:'https://heyzip.kr/building/4121010200102350000'}]}];
const norm = s => nameKey(s);
export function matchesName(name,q){const a=norm(name),b=norm(q);return b.length>=3&&a.includes(b);}
export function seedMatches(q){return SEEDS.filter(x=>[x.name,...x.aliases].some(n=>matchesName(n,q)));}
export function liveMatches(feed,q){
 return Object.entries(feed?.LIVEP||{}).flatMap(([key,rows])=>{
  const [sgg,dong,...rest]=key.split('|'),name=rest.join('|');
  if(!DISTRICTS.includes(sgg)||!matchesName(name,q)||!Array.isArray(rows))return [];
  const prices=rows.filter(r=>r[0]>0&&r[1]>0&&r[2]>=1).map(r=>({py:r[0],price:r[1],n:r[2],last:r[4]||null}));
  return prices.length?[{sgg,dong,name,prices}]:[];
 });
}
export function listMatches(items,sgg,q){
 return items.filter(x=>matchesName(x.kaptName,q)&&/^A\d{7,12}$/.test(String(x.kaptCode||''))&&(!x.bjdCode||String(x.bjdCode).slice(0,5)===sgg)).map(x=>({sgg,code:String(x.kaptCode),name:String(x.kaptName)}));
}
export function verifiedBasic(candidate,basic,live=[]){
 if(!basic||norm(basic.kaptName)!==norm(candidate.name))return null;
 if(basic.bjdCode&&String(basic.bjdCode).slice(0,5)!==candidate.sgg)return null;
 const units=Number(String(basic.kaptdaCnt??'').replace(/,/g,''));
 if(!Number.isInteger(units)||units<300)return null;
 const sale=String(basic.codeSaleNm||'');
 if(/임대/.test(sale)&&!/분양/.test(sale))return null;
 const area=String(basic.kaptAddr||basic.doroJuso||'').trim();
 if(!area)return null;
 const date=String(basic.kaptUsedate||basic.kaptUseDate||'');
 const year=/^(19|20)\d{2}/.test(date)?Number(date.slice(0,4)):null;
 const same=live.filter(x=>x.sgg===candidate.sgg&&norm(x.name)===norm(candidate.name)&&x.dong&&area.includes(x.dong));
 return {name:candidate.name,sgg:candidate.sgg,area,units,year,source:'국토교통부 K-apt',sourceUrl:'https://www.data.go.kr/data/15058453/openapi.do',prices:same.length===1?same[0].prices:[]};
}
export function mergeCandidates(rows){
 const out=new Map();for(const r of rows){if(!r)continue;const key=r.sgg+'|'+norm(r.name)+'|'+norm(r.area);const prev=out.get(key);if(!prev||r.source==='국토교통부 K-apt')out.set(key,r);}
 return [...out.values()];
}
