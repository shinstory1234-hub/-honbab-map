/* SOURCE OF TRUTH for the lazy-loaded detail module.
   scripts/build-apt-assets.mjs applies its literal replacements to this file
   and writes the result to public/apt-stage1-extra.js (gitignored, generated).
   Do NOT edit public/apt-stage1-extra.js. Legacy lib/apt-stage1-extra.br.part*
   files are no longer read by the build (kept on disk only as history). */

/* opt-in functionality; loaded only after opening a detail or map layer */
(function(){
'use strict';
if(window.AP1X)return;
var styles=document.createElement('style');
styles.textContent=`
.ap1x-row{display:flex;align-items:center;justify-content:space-between;gap:9px;padding:9px 0;border-bottom:1px solid var(--border-soft);font-size:13px}
.ap1x-row small{display:block;font-size:11px;color:var(--text-tertiary);line-height:1.6}
.ap1x-row button,.ap1x-row a{flex:none;min-height:44px;padding:0 8px;display:inline-flex;align-items:center;color:var(--primary-soft-fg);font-size:12.5px;font-weight:750}
.ap1x-link{color:var(--primary-soft-fg);text-decoration:underline;font-size:12px;line-height:2}
.ap1x-box{background:var(--bg-subtle);border:1px solid var(--border);border-radius:6px;padding:12px;margin:9px 0;font-size:13px;line-height:1.7}
.ap1x-note{font-size:11.5px;color:var(--text-tertiary);line-height:1.65;margin:8px 0}
.ap1x-warn{font-size:12px;color:var(--warning-fg);line-height:1.6;margin:8px 0}
.ap1x-btn{min-height:44px;font-size:12.5px;font-weight:700;padding:9px 13px;border:1px solid var(--border);border-radius:8px;color:var(--primary-soft-fg);background:var(--bg)}
.ap1x-btn[aria-pressed=true]{background:var(--primary-soft-bg);border-color:var(--primary)}
.ap1x-missing{color:var(--text-tertiary)}
.ap1x-toast{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:10px 0;padding:10px 12px;border:1px solid var(--primary);border-radius:8px;background:var(--primary-soft-bg);color:var(--primary-soft-fg);font-size:12.5px;font-weight:600;line-height:1.45}
.ap1x-toast[hidden]{display:none}
.ap1x-peek-btn{flex:none;min-height:44px;padding:0 12px;border-radius:6px;background:var(--primary);color:#fff;font-size:12.5px;font-weight:700;white-space:nowrap}
.ap1x-flex{display:flex;flex-wrap:wrap;gap:8px;margin:9px 0}
.ap1x-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 12px}
.ap1x-grid label{display:block;font-size:12px;color:var(--text-secondary)}
.ap1x-grid input,.ap1x-grid select{width:100%;min-height:38px;border:1px solid var(--border);border-radius:5px;padding:8px 10px;margin-top:4px;background:var(--bg);color:var(--text);font-size:15px}
.ap1x-mapbtn{position:absolute;z-index:6;right:12px;top:104px;background:var(--bg);color:var(--text);border:1px solid var(--border);box-shadow:var(--shadow-float);padding:8px 12px;border-radius:5px;font-size:13px;font-weight:750}
.ap1x-mapbtn.on{background:#1d4ed8;border-color:#1d4ed8;color:#fff}
.ap1x-layerbox{position:absolute;z-index:7;left:12px;right:12px;top:147px;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:10px;box-shadow:var(--shadow-float);padding:10px 10px 8px}
.ap1x-lh{display:flex;align-items:center;justify-content:space-between;font-size:13px;font-weight:800;margin:0 2px 8px}
.ap1x-lh button{border:0;background:none;color:var(--text-tertiary);font-size:18px;line-height:1;padding:2px 6px}
.ap1x-chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.ap1x-chips::-webkit-scrollbar{display:none}
.ap1x-chips button{flex:none;border:1px solid var(--border);background:var(--bg);color:var(--text);border-radius:999px;padding:7px 12px;font-size:13px;font-weight:700;white-space:nowrap}
.ap1x-chips button.on{background:#1d4ed8;border-color:#1d4ed8;color:#fff}
.ap1x-layerbox p{font-size:11px;line-height:1.5;color:var(--text-tertiary);margin:8px 2px 0}
.ap1x-mark{background:#fff;border:1px solid #1d4ed8;color:#1d4ed8;border-radius:4px;padding:4px 6px;font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 2px 6px #0002;cursor:pointer}
.ap1x-orange{background:#fff6e8;border-color:#b26a00;color:#925100}
.ap1x-rail{display:flex;align-items:center;gap:5px;background:#fff;border:2px solid var(--lc);color:#111;border-radius:999px;padding:3px 9px 3px 4px;font-size:11.5px;font-weight:750;white-space:nowrap;box-shadow:0 2px 6px #0002;cursor:pointer}
.ap1x-rail i{font-style:normal;background:var(--lc);color:#fff;border-radius:999px;padding:1px 6px;font-size:10px;font-weight:800}
.ap1x-pop{position:relative;background:#fff;border-radius:12px;box-shadow:0 6px 24px #0003;padding:12px 14px;min-width:190px;max-width:250px;font-size:13px;color:#111;line-height:1.5}
.ap1x-pop b{font-size:15px;display:block;margin-bottom:6px}
.ap1x-pop .ln{display:inline-block;color:#fff;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:800;margin:0 4px 6px 0}
.ap1x-pop small{display:block;color:#6b7280;font-size:11.5px}
.ap1x-pop a{display:inline-block;margin-top:6px;color:#1d4ed8;font-weight:750;font-size:12.5px}
.ap1x-pop button{position:absolute;right:6px;top:4px;border:0;background:none;font-size:18px;color:#9ca3af}
.dk :is(.ap1x-rail,.ap1x-pop,.ap1x-mark){background:var(--bg-muted);color:var(--text)}
.dk .ap1x-pop small{color:var(--text-tertiary)}
.dk .ap1x-pop a{color:var(--primary-soft-fg)}
.dk .ap1x-orange{background:#2a2117;color:var(--warning-fg);border-color:#5c3d16}
`;
document.head.appendChild(styles);
var E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
var link=(title,url)=>'<a class="ap1x-link" target="_blank" rel="noopener noreferrer" href="'+E(url)+'">'+E(title)+' ↗</a>';
var sec=(title,sub,html)=>'<section class="sec" data-ap1x="1"><h3>'+E(title)+' <small>'+E(sub)+'</small></h3>'+html+'</section>';
var n=v=>Number.isFinite(Number(v))?Number(v):0;
var won=v=>Math.round(v).toLocaleString()+'만원';
var overlays=[],pathOverlay=null,placesCache={},lastDetail=null;
function wipeMap(){if(pop){pop.setMap(null);pop=null;}overlays.forEach(o=>{try{o.setMap(null);}catch(e){}});overlays=[];pins=[];if(pathOverlay){pathOverlay.setMap(null);pathOverlay=null;}}
function pos(d){const g=d.g||{};const la=n(g.lat||d.lat),lo=n(g.lng||d.lng);return la&&lo?[la,lo]:null;}
function school(d){
 const h=(window.HAK||{})[d.n+'|'+d.area]||[],g=d.g||{};
 return sec('배정 학교·학원가','교육지원청 최종 확인',
 '<dl class="facts"><div><dt>배정 초등학교<small>2026.09 공식 통학구역</small></dt><dd data-ap1x-school>조회 중…</dd></div>'
 +(g.scn?'<div><dt>가장 가까운 초등학교</dt><dd>'+E(g.scn)+' · '+fmtM(g.sc)+'</dd></div>':'')
 +(h[3]?'<div><dt>가장 가까운 중학교<small>배정과 다를 수 있음</small></dt><dd>'+E(h[3])+' · '+E(h[4])+'m</dd></div>':'')
 +(h[0]!=null?'<div><dt>수학·영어 학원<small>반경 1km</small></dt><dd>'+n(h[0]).toLocaleString()+'곳</dd></div>':'')+'</dl>'
 +'<div class="ap1x-flex">'+link('교육부 학구도','https://schoolzone.emac.kr/')+link('학교알리미','https://www.schoolinfo.go.kr/')+'</div>');
}
function tax(d){
 const price=(d.p/10000).toFixed(2),m=money(d),loan=Math.max(0,Number(m.loan||0)/10000).toFixed(2);
 return sec('총매수비용 계산','실제 매수가·전용면적 입력',
 '<div class="ap1x-grid">'
 +'<label>매수가 (억원)<input type="number" name="buy" min=".01" step=".01" value="'+price+'"></label>'
 +'<label>대출 실행액 (억원)<input type="number" name="loan" min="0" step=".01" value="'+loan+'"></label>'
 +'<label>등기상 전용면적 (㎡)<input type="number" name="exclusive" min="1" step=".01" placeholder="면적 직접 입력"></label>'
 +'<label>법무·등기비 (만원)<input type="number" name="legal" min="0" step="1" value="0"></label>'
 +'<label>취득 유형<select name="taxkind"><option value="normal">일반 1주택</option><option value="multi">다주택·법인 별도 확인</option></select></label>'
 +'<label>중개보수<select name="broker"><option value="max">상한 요율</option><option value="0">없음</option></select></label>'
 +'<label>감면액 직접 입력 (만원)<input type="number" name="credit" min="0" step="1" value="0"></label>'
 +'<label>중개보수 부가세<select name="vat"><option value="1">10% 포함</option><option value="0">제외</option></select></label>'
 +'</div><div class="ap1x-box" data-ap1x-cost role="status">계산 중</div>'
 +'<p class="ap1x-warn">전용면적 미확인 시 농특세는 미반영됩니다. 실제 세액은 주택 수, 지역, 생애최초 감면, 취득시점에 따라 다르며 법무비 0원은 별도 견적 입력 전 상태입니다.</p>'
 +link('위택스 취득세 확인','https://www.wetax.go.kr/'));
}
function recalc(el){
 const v=k=>n(el.querySelector('[name="'+k+'"]')?.value),P=v('buy')*10000,L=v('loan')*10000,ex=v('exclusive'),credit=v('credit'),legal=v('legal');
 const box=el.querySelector('[data-ap1x-cost]');if(!box)return;
 if(P<=0||L<0||L>P||legal<0||credit<0){box.textContent='매수가와 대출·비용을 확인하세요.';return;}
 if(el.querySelector('[name=taxkind]').value==='multi'){box.innerHTML='다주택·법인은 개별 상황별 세율이 다르므로 '+link('위택스에서 확인','https://www.wetax.go.kr/');return;}
 const e=P/10000,rate=e<=6?1:e<9?e*2/3-3:3,acq=P*rate/100,edu=acq*.1,rural=ex>85?P*.002:0;
 const br=e<.5?.6:e<2?.5:e<9?.4:e<12?.5:e<15?.6:.7;
 const brokerage=el.querySelector('[name=broker]').value==='0'?0:P*br/100,vat=el.querySelector('[name=vat]').value==='1'?brokerage*.1:0;
 const cut=Math.min(acq+edu+rural,credit),cost=acq+edu+rural+brokerage+vat+legal-cut;
 box.innerHTML='취득세 '+won(acq)+' · 지방교육세 '+won(edu)+(ex>85?' · 농특세 '+won(rural):'')+'<br>'
 +'중개보수 '+won(brokerage)+' · 부가세 '+won(vat)+' · 법무·등기 '+won(legal)
 +(cut?'<br>직접 입력한 감면액 -'+won(cut):'')+'<br>부대비용 <b>'+won(cost)+'</b>'
 +'<br>매수가 '+won(P)+' − 대출 '+won(L)+' + 비용<br>'
 +'<strong style="font-size:17px;color:var(--primary-soft-fg)">준비할 현금 '+won(P-L+cost)+'</strong>'
 +(ex<=0?'<p class="ap1x-warn">전용면적 미입력: 85㎡ 초과 여부 확인 전 금액입니다.</p>':'')
 +'<p class="ap1x-note">세율 '+rate.toFixed(3)+'% · 중개보수 상한 '+br+'% · 일반 1주택 참고 계산</p>';
}
function flats(d){
 const types=(d.types||[]).filter(t=>Number.isFinite(t.py)&&Number.isFinite(t.p)&&t.p>0).sort((a,b)=>a.py-b.py);
 if(!types.length)return '';
 return sec('전체 평형별 시세','누르면 실거래 차트',
 types.map(t=>{
  const inb=CAPT===35?t.p>=300000:t.p>CAPLO&&t.p<=CAPHI;
  const same=sibs(d).find(q=>q.py===t.py);
  return '<div class="ap1x-row"><div><b>'+t.py+'평'+(inb?' <span style="color:var(--primary-soft-fg);font-size:11px">예산 안</span>':'')+'</b>'
    +'<small>평당 '+Math.round(t.p/t.py).toLocaleString()+'만 · 12개월 '+n(t.n)+'건</small></div><span style="margin-left:auto;font-weight:750;font-size:14px">'+eok(t.p)+'</span>'
    +'<button type="button" data-ap1x-flat="'+t.py+'" data-ap1x-idx="'+(same?D.indexOf(same):-1)+'">차트</button></div>';
 }).join('')+'');
}
function building(d){
 const land=landOf(d),facts=[
  ['세대수',unitN(d)?unitN(d).toLocaleString()+'세대':'미확인',d.unitsK?'K-apt 자료':'단지 데이터'],
  ['준공',d.year?d.year+'년':'미확인',d.year?'단지 데이터':'미확인'],
  ['용적률',land&&Number.isFinite(land[2])?Math.round(land[2])+'%':'미확인',land?String(land[1]||'건축물대장·공개자료'):'미확인'],
  ['건폐율','미확인','자료 미확보'],
  ['최고 층수','미확인','건축물대장 확인 필요'],
  ['세대당 주차','미확인','자료 미확보'],
  ['난방','미확인','자료 미확보'],
  ['시공사','미확인','자료 미확보']
 ];
 const issue='https://github.com/shinstory1234-hub/-honbab-map/issues/new?title='+encodeURIComponent('[단지정보 정정] '+d.n+' '+d.area)
   +'&body='+encodeURIComponent('단지: '+d.n+' '+d.area+'\n정정 항목:\n올바른 수치:\n공식 근거 URL:\n');
 return sec('단지 기본정보','확인·추정·미확인 구분',
 '<dl class="facts tnum">'+facts.map(a=>'<div><dt>'+E(a[0])+'<small>'+E(a[2])+'</small></dt><dd class="'+(a[1]==='미확인'?'ap1x-missing':'')+'">'+E(a[1])+'</dd></div>').join('')+'</dl>'
 +'<p class="ap1x-note">확인되지 않은 항목은 추정하지 않고 미확인으로 표시합니다.</p>'
 +'<div class="ap1x-flex">'+link('K-apt에서 주차·난방 보기','https://www.k-apt.go.kr/')+link('정보 오류 제보',issue)+'</div>');
}
function renewal(d){
 const i=verifiedProjectOf(d),age=2026-d.year,st=d.stage;
 if(age<30&&!i&&!(st?.steps?.length))return '';
 return sec('정비사업 단계',i?E(i.date)+' 공식 고시':'공식 고시 미확인',
 '<dl class="facts"><div><dt>현재 단계</dt><dd>'+(i?E(i.label):'추진 여부 확인 필요')+'</dd></div>'
 +(i?'<div><dt>다음 단계</dt><dd>'+(i.phase==='public_review'?'정비구역 지정':'후속 고시')+'</dd></div>':'')+'</dl>'
 +(st?.steps?.length?'<ol class="stage">'+st.steps.map((s,k)=>'<li class="'+(k<st.at?'done':k===st.at?'now':'')+'"><span>'+(k+1)+'</span>'+E(s)+'</li>').join('')+'</ol>':'')
 +(i?.url?'<div class="ap1x-flex">'+link('공식 자료 원문',i.url)+'</div>':''));
}
function stake(d){
 const land=landOf(d),i=verifiedProjectOf(d);
 if(2026-d.year<25&&!i)return '';
 const rows=[['기존 용적률',land?Math.round(land[2])+'%':''],['평형당 대지면적',land?land[0].toFixed(1)+'㎡ · 추정':''],
  ['계획 용적률',i?.plannedFar?E(i.plannedFar)+'%':''],['공식 분담금',i?.contribution?E(i.contribution):''],
  ['예상 분담금 (이 평형)',land&&Number.isFinite(d.m?.bun)?eok(Math.abs(d.m.bun))+(d.m.bun<0?' 환급':' 납부')+' · 모델 추정':'']].filter(r=>r[1]);
 if(!rows.length)return '';
 return sec('대지지분·분담금','추정치 포함',
 '<dl class="facts">'+rows.map(r=>'<div><dt>'+r[0]+'</dt><dd>'+r[1]+'</dd></div>').join('')+'</dl>'
 +'<p class="ap1x-note">추정치는 실제 등기 대지지분·관리처분 분담금이 아닙니다.</p>');
}
function slope(d){
 const v=d.g?.dh;
 return v==null?'역 방면 고도 차이 미확인':'역 방면 대표 두 지점 높이 차이 '+Math.abs(v).toFixed(0)+'m · 단지 '+(v>0?'높음':v<0?'낮음':'비슷함')+' (실제 경사도는 경로별 상이)';
}
function living(d){
 return sec('도보 생활권','지도에 범위 표시',
 '<dl class="facts"><div><dt>가까운 역<small>직선거리</small></dt><dd>'+(d.cur?.n?E(d.cur.n)+' '+fmtM(d.cur.m):'미확인')+'</dd></div>'
 +(d.g?.dh!=null?'<div><dt>역 방향 높이 차이</dt><dd>'+Math.abs(d.g.dh).toFixed(0)+'m '+(d.g.dh>0?'높음':d.g.dh<0?'낮음':'평지')+'</dd></div>':'')+'</dl>'
 +'<div class="ap1x-flex"><button type="button" class="ap1x-btn" data-ap1x-zone="radius" aria-pressed="false">반경 1km</button><button type="button" class="ap1x-btn" data-ap1x-zone="iso" aria-pressed="false">도보 15분</button><button type="button" class="ap1x-btn" data-ap1x-zone="off" aria-pressed="false">해제</button><button type="button" class="ap1x-btn" data-ap1x-fetch>주변 시설 찾기</button></div>'
 +'<div class="ap1x-toast" data-ap1x-toast role="status" aria-live="polite" hidden></div>'
 +'<div data-ap1x-pois role="status"></div>');
}
function placesSearch(p,q,keyword){
 return new Promise(resolve=>{
  try{
   const api=new kakao.maps.services.Places(),params={location:new kakao.maps.LatLng(p[0],p[1]),radius:2000,sort:kakao.maps.services.SortBy.DISTANCE,size:15};
   const cb=(list,status)=>resolve(status===kakao.maps.services.Status.OK?list:[]);
   keyword?api.keywordSearch(q,cb,params):api.categorySearch(q,cb,params);
  }catch(e){resolve([]);}
 });
}
async function getFacilities(d){
 const p=pos(d),key=d.n+'|'+d.area;if(!p||!window.kakao?.maps?.services?.Places)return null;
 if(placesCache[key])return placesCache[key];
 const list=await Promise.all(KINDS.map(async k=>{
  const rows=await placesSearch(p,k[1],k[2]),seen=new Set();
  return [k[0],rows.filter(r=>{
   const key=r.id;if(!key||seen.has(key))return false;seen.add(key);
   return hav(p[0],p[1],+r.y,+r.x)<1900 && (!['초등학교','중학교','고등학교'].includes(k[0]) || (r.category_name||'').split(' > ').pop()===k[0]);
  }).slice(0,k[0]==='학원'?10:3).map(r=>({n:r.place_name,cat:r.category_name,lat:+r.y,lng:+r.x,url:r.place_url,dist:hav(p[0],p[1],+r.y,+r.x)}))];
 }));
 return placesCache[key]=Object.fromEntries(list);
}
function decode6(s){
 let i=0,la=0,lo=0,out=[];
 while(i<s.length){const a=[];for(let t=0;t<2;t++){let r=0,sh=0,v=0;do{v=s.charCodeAt(i++)-63;r|=(v&31)<<sh;sh+=5;}while(v>=32&&i<s.length);a.push((r&1)?~(r>>1):r>>1);}la+=a[0];lo+=a[1];out.push(new kakao.maps.LatLng(la/1e6,lo/1e6));}
 return out;
}
async function showWalk(d,btn){
 const p=pos(d),target=btn.closest('li')?.querySelector('.ap1x-walkout');if(!p||!target)return;
 btn.disabled=true;target.textContent='보행 경로 조회 중…';
 try{
  const r=await fetch('/api/apt-walk-route?a='+p.join(',')+'&b='+btn.dataset.to);
  if(!r.ok)throw Error('unavailable');
  const j=await r.json();target.textContent='도로망 기준 약 '+j.minutes+'분 · '+fmtM(j.meters)+' (대표 좌표 기준)';
  if(j.polyline&&typeof map!=='undefined'&&map&&window.kakao?.maps?.Polyline){
   if(pathOverlay)pathOverlay.setMap(null);
   const path=decode6(j.polyline);
   if(path.length>=2){pathOverlay=new kakao.maps.Polyline({path,strokeWeight:4,strokeColor:'#0066ff',strokeOpacity:.85});pathOverlay.setMap(map);}
  }
 }catch(e){target.textContent='경로 서버 조회 실패 · 카카오맵에서 보행 경로를 직접 확인하세요.';}
 finally{btn.disabled=false;}
}
function showFacilities(d,root,data){
 const dest=root.querySelector('[data-ap1x-pois]');if(!dest)return;
 dest.innerHTML=KINDS.map(k=>{
  const row=data[k[0]]||[];
  return '<details '+(['역','초등학교','마트','공원','병원'].includes(k[0])?'open':'')+'><summary style="padding:10px 0;font-size:13px;font-weight:750;cursor:pointer">'+E(k[0])+' '+row.length+'곳</summary>'
  +'<ul style="padding:0;list-style:none">'+(row.length?row.map(p=>
   '<li style="border-bottom:1px solid var(--border-soft);padding:10px 0"><div class="ap1x-row"><div><b>'+E(p.n)+'</b><small>직선 '+fmtM(p.dist)+' · '+E(p.cat||'')+'</small></div><button type="button" data-to="'+p.lat+','+p.lng+'">도보 경로 계산</button></div><p class="ap1x-walkout ap1x-note"></p>'
   +(p.url?link('카카오 장소 상세',p.url):'')+'</li>').join(''):'<li class="ap1x-note">검색 결과 없음</li>')+'</ul></details>';
 }).join('')+'<p class="ap1x-note">학교 배정과 학원 과목·브랜드는 장소명만으로 확정하지 않습니다. 학원 과목은 결과의 장소명과 링크에서 확인하세요.</p>';
 dest.querySelectorAll('[data-to]').forEach(b=>b.onclick=()=>showWalk(d,b));
}
async function showZone(d,choice,root){
 wipeMap();
 const toast=root?.querySelector('[data-ap1x-toast]');
 root?.querySelectorAll('[data-ap1x-zone]').forEach(b=>b.setAttribute('aria-pressed',String(choice!=='off'&&b.dataset.ap1xZone===choice)));
 const notify=(msg,withPeek)=>{
  if(!toast)return;
  toast.hidden=false;
  toast.innerHTML='<span>'+E(msg)+'</span>'+(withPeek?'<button type="button" class="ap1x-peek-btn">지도에서 보기 ↗</button>':'');
  const pb=toast.querySelector('.ap1x-peek-btn');
  if(pb)pb.onclick=()=>{if(typeof window.aptDetailPeek==='function')window.aptDetailPeek();else document.getElementById('mapPeekBtn')?.click();};
 };
 if(choice==='off'){notify('지도 범위 표시를 해제했어요.',false);return;}
 if(typeof map==='undefined'||!map||!window.kakao?.maps){notify('지도가 아직 준비되지 않았어요. 잠시 후 다시 눌러주세요.',false);return;}
 const p=pos(d);if(!p){notify('이 단지의 지도 좌표를 확인하지 못했어요.',false);return;}
 let drawn=false;
 if(choice==='radius'){
  const circ=new kakao.maps.Circle({center:new kakao.maps.LatLng(p[0],p[1]),radius:1000,strokeWeight:2,strokeColor:'#0066ff',strokeOpacity:.85,fillColor:'#0066ff',fillOpacity:.09});
  circ.setMap(map);overlays.push(circ);drawn=true;
 }else if(choice==='iso'){
  notify('도보 15분 보행 영역을 계산하고 있어요…',false);
  try{
   const r=await fetch('/api/apt-walk-route?iso=1&a='+p.join(','));if(!r.ok)throw Error('iso');
   const j=await r.json();(j.rings||[]).forEach(ring=>{
    const poly=new kakao.maps.Polygon({path:ring.map(v=>new kakao.maps.LatLng(v[0],v[1])),strokeWeight:2,strokeColor:'#0066ff',fillColor:'#0066ff',fillOpacity:.13});
    poly.setMap(map);overlays.push(poly);
   });
   drawn=true;
  }catch(e){notify('보행 영역을 확인할 수 없습니다. 경로 서버 일시 제한 가능.',false);return;}
 }
 if(drawn){
  map.panTo(new kakao.maps.LatLng(p[0],p[1]));
  notify(choice==='radius'?'반경 1km 범위를 지도에 표시했어요 — 아래 "지도에서 보기"에서 확인':'도보 15분 범위를 지도에 표시했어요 — 아래 "지도에서 보기"에서 확인',true);
 }
}
function detail(d,body){
 if(!body?.isConnected)return;
 const key=d.cxKey+'|'+d.py;if(body.dataset.ap1xDetail===key&&body.querySelector('[data-ap1x="1"]'))return;
 body.dataset.ap1xDetail=key;
 body.querySelectorAll('[data-ap1x="1"]').forEach(el=>el.remove());
 body.querySelectorAll('[data-ap1-panel]').forEach(p=>{if(/^(확인된 평형별 시세|단지 기본정보)/.test(p.querySelector('h3')?.textContent||''))p.remove();});
 const host=body.querySelector('.lede');if(!host)return;
 const div=document.createElement('div');div.innerHTML=living(d)+school(d)+flats(d)+building(d)+renewal(d)+stake(d);
 host.after(div);lastDetail=d;
 if(window.APT_DX_INFO&&typeof window.aptLkey==='function'){const j=window.APT_DX_INFO[window.aptLkey(d)];if(j)updateDx(d,j,body);}
 fetch('/api/apt-school?k='+encodeURIComponent(d.n+'|'+d.area)).then(r=>{if(!r.ok)throw Error('school');return r.json();}).then(j=>{const box=(body.querySelector('[data-ap1x-school]')||div.querySelector('[data-ap1x-school]'));if(!box)return;if(!j.matched){box.textContent='학구도에서 확인';return;}const zones=j.zones||[];box.innerHTML=zones.map(q=>E((q.s||[]).join('·'))+(q.type==='0'?'':' <small>(공동학구)</small>')).join('<br>')||'확인 필요';}).catch(()=>{const box=(body.querySelector('[data-ap1x-school]')||div.querySelector('[data-ap1x-school]'));if(box)box.textContent='학구도에서 확인';});
 const cost=div.querySelector('[data-ap1x-cost]')?.closest('section');
 if(cost){cost.querySelectorAll('input,select').forEach(el=>el.addEventListener('input',()=>recalc(cost)));recalc(cost);}
 div.querySelectorAll('[data-ap1x-flat]').forEach(b=>b.onclick=()=>{
  const idx=+b.dataset.ap1xIdx;
  if(idx>=0&&idx!==D.indexOf(d)){select(idx,false);return;}
  const target=+b.dataset.ap1xFlat,chips=[...body.querySelectorAll('.dxbox .dxa')];
  const chip=chips.find(c=>parseInt(c.textContent,10)===target)||chips.find(c=>Math.abs(+c.dataset.v-target*3.3058*.76)<8);
  const a=body.querySelector('.dxbox .dxarea');
  if(chip&&!chip.classList.contains('on'))chip.click();
  else if(a){const opt=[...a.options].find(o=>Math.abs(+o.value-target*3.3058*.76)<8);if(opt){a.value=opt.value;a.dispatchEvent(new Event('change'));}}
  (body.querySelector('.dxbox .dxc')||body.querySelector('.dxbox'))?.scrollIntoView({block:'center',behavior:'smooth'});
 });
 div.querySelectorAll('[data-ap1x-zone]').forEach(b=>b.onclick=()=>showZone(d,b.dataset.ap1xZone,b.closest('section')||body));
 const fetchBtn=div.querySelector('[data-ap1x-fetch]');
 if(fetchBtn)fetchBtn.onclick=async()=>{
  const hostSec=fetchBtn.closest('section')||body;
  fetchBtn.disabled=true;fetchBtn.textContent='시설 조회 중…';
  const data=await getFacilities(d);
  fetchBtn.disabled=false;fetchBtn.textContent='생활시설 다시 보기';
  if(data)showFacilities(d,hostSec,data);
  else{const po=hostSec.querySelector('[data-ap1x-pois]');if(po)po.textContent='지도 SDK가 아직 준비되지 않았습니다. 지도 로딩 후 다시 눌러주세요.';}
 };
}
const LC=[[/GTX-A/,'#7c4674'],[/GTX-B/,'#1f5fbf'],[/GTX-C/,'#1f7347'],[/신안산/,'#0b7a8a'],[/월판/,'#b45309'],[/인동/,'#6344a8'],[/동북/,'#c2185b'],[/신분당/,'#d31145'],[/9호선/,'#6e5f3d'],[/7호선/,'#596200'],[/1호선/,'#0052a4']];
const lineColor=t=>{for(const [re,c] of LC)if(re.test(t))return c;return '#475569';};
const lines=t=>String(t).replace(/\(.*?\)/g,'').split(/[·,]/).map(x=>x.trim().split(/\s+/)[0]).filter(Boolean);
let pop=null;
function popup(p,html){
 if(pop)pop.setMap(null);
 const el=document.createElement('div');el.className='ap1x-pop';el.innerHTML='<button type="button" aria-label="닫기">×</button>'+html;
 el.querySelector('button').onclick=e=>{e.stopPropagation();pop.setMap(null);pop=null;};
 pop=new kakao.maps.CustomOverlay({position:new kakao.maps.LatLng(p[0],p[1]),content:el,zIndex:1000,yAnchor:1.25,clickable:true});pop.setMap(map);
}
function mk(label,p,kind,click,color,tag){
 const el=document.createElement('div');
 if(color){el.className='ap1x-rail';el.style.setProperty('--lc',color);el.innerHTML=(tag?'<i>'+E(tag)+'</i>':'')+E(label);}
 else{el.className='ap1x-mark'+(kind==='red'?' ap1x-orange':'');el.textContent=label;}
 /* clickable:false → 표시 위에서 시작한 드래그도 지도가 받음. 끌었으면 클릭 무시 */
 const overlay=new kakao.maps.CustomOverlay({position:new kakao.maps.LatLng(p[0],p[1]),content:el,zIndex:900,yAnchor:1.1,clickable:false});
 overlay.setMap(map);overlays.push(overlay);pins.push({o:overlay,el,p,pri:pins.length});
 let sx=0,sy=0;el.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;});
 el.onclick=e=>{if(Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)>8)return;e.stopPropagation();click();};
}
/* 겹치는 표시는 숨김(앞에 넣은 것 우선) — 지도 멈출 때마다 다시 계산 */
let pins=[],dcl=false;
function declutter(){
 if(!pins.length||typeof map==='undefined'||!map)return;
 const pr=map.getProjection(),box=[];
 pins.forEach(q=>{
  const c=pr.containerPointFromCoords(q.o.getPosition()),w=q.w||(q.w=q.el.offsetWidth)||120,h=q.h||(q.h=q.el.offsetHeight)||26;
  const r=[c.x-w/2-3,c.y-h-6,c.x+w/2+3,c.y];
  const hit=box.some(b=>r[0]<b[2]&&r[2]>b[0]&&r[1]<b[3]&&r[3]>b[1]);
  q.el.style.display=hit?'none':'';if(!hit)box.push(r);
 });
}
function layer(type){
 wipeMap();
 if(typeof map==='undefined'||!map||!window.kakao?.maps)return 0;
 let count=0;
 if(type==='rail'){
  FUT.forEach((r,i)=>{const p=r[3]||(FUTPOS&&FUTPOS[i]);if(!p||!Number.isFinite(p[0]))return;
   const ls=lines(r[1]),c=lineColor(ls[0]||r[1]),nm=r[0].replace(/ \d+호선$/,'').replace(/ KTX$/,'').replace(/역$/,'')+(/신설/.test(r[1])?'(신설)':'');
   mk(nm,p,'rail',()=>popup(p,'<b>'+E(r[0].replace(/ \d+호선$/,''))+'</b>'+ls.map(l=>'<span class="ln" style="background:'+lineColor(l)+'">'+E(l)+'</span>').join('')+'<div>개통 목표 <b style="display:inline;font-size:13px">'+r[2]+'년</b></div><small>사업 일정에 따라 바뀔 수 있어요</small>'),c,(ls[0]||'').replace(/선$/,''));count++;
  });
 }
 if(type==='redevelop'){
  const used=new Set(),facts=window.APT_REDEV_FACTS||{},ST=window.APT_REDEV_STAGE||{};
  const SG={3:['관리처분','관리처분인가','#b91c1c'],2:['사업시행','사업시행인가','#dc2626'],1:['조합설립','조합설립인가 · 사업시행자 지정','#c2410c'],.75:['구역지정','정비구역 지정','#a15600'],.5:['정비계획','추진위 · 정비계획 입안·공람','#854d0e'],.25:['추진준비','신속통합기획 자문 · 추진 준비','#57534e']};
  D.forEach(d=>{
    const k=d.n+'|'+d.area,v=facts[k],g=SG[ST[k]],p=pos(d);if(!p||used.has(k)||!v&&!g)return;used.add(k);
    if(v){if(used.has(v.zone+'|'+d.area))return;used.add(v.zone+'|'+d.area);
     const op=v.phase!=='public_review';
     mk(v.zone+'구역',p,'red',()=>popup(p,'<b>'+E(v.zone)+'구역</b><span class="ln" style="background:'+(op?'#c2410c':'#854d0e')+'">'+E(v.label)+'</span><small>'+E(v.notice)+' · '+E(v.date)+'</small><a href="'+E(v.url)+'" target="_blank" rel="noopener">공식 원문 보기 ↗</a>'),op?'#c2410c':'#854d0e',op?'시행자 지정':'공람');count++;return;}
    const seoul=/^서울/.test(d.area);
    mk(d.n.replace(/아파트$/,'').slice(0,12),p,'red',()=>popup(p,'<b>'+E(d.n)+'</b><span class="ln" style="background:'+g[2]+'">'+E(g[1])+'</span><small>'+(seoul?'서울 정비사업 정보몽땅·구청 발표':'시·구청 발표')+' 기준(2026.11) · 단계는 바뀔 수 있어요</small>'+(seoul?'<a href="https://cleanup.seoul.go.kr/" target="_blank" rel="noopener">정비몽땅에서 확인 ↗</a>':'')),g[2],g[0]);count++;
  });
 }
 return count;
}
function geoProjects(kind,msg){
 const portal='https://xn--3-3u6ey6lv7rsa.kr/kor/CMS/Contents/Contents.do?mCode=MN036';
 const newTown=[
  ['남양주 왕숙','경기 남양주시 진접읍 연평리',portal,'공공주택지구 사업 중 · 지구계획 및 일정은 원문 확인'],
  ['남양주 왕숙2','경기 남양주시 일패동','https://www.nyj.go.kr/www/contents.do?key=3039','공공주택지구 사업 중'],
  ['하남 교산','경기 하남시 교산동',portal,'공공주택지구 사업 중'],
  ['인천 계양','인천 계양구 동양동',portal,'공공주택지구 사업 중'],
  ['고양 창릉','경기 고양시 덕양구 원흥동',portal,'공공주택지구 사업 중'],
  ['부천 대장','경기 부천시 오정구 대장동',portal,'공공주택지구 사업 중']
 ];
 const roads=[
  ['동부간선도로 지하화(대표 공구)','서울 성동구 자동차시장3길 64','https://news.seoul.go.kr/citybuild/road_infra','공사 중 · 계획 2029년 준공(변경 가능)']
 ];
 const plans=kind==='land'?newTown:roads;
 wipeMap();
 if(typeof map==='undefined'||!map||!window.kakao?.maps?.services?.Geocoder){msg.textContent='지도 SDK가 준비되지 않았습니다.';return;}
 msg.textContent=plans.length+'개 공식 사업, 지명 대표 위치 조회 중…';
 const geocoder=new kakao.maps.services.Geocoder();let done=0,shown=0;
 plans.forEach(row=>{
  geocoder.addressSearch(row[1],(res,status)=>{
   done++;
   if(status===kakao.maps.services.Status.OK&&res?.length){
     const p=[Number(res[0].y),Number(res[0].x)];
     mk(row[0],p,'red',()=>popup(p,'<b>'+E(row[0])+'</b><div>'+E(row[3])+'</div><small>표시 위치는 '+E(row[1])+' 기준 참고 지점이에요</small><a href="'+E(row[2])+'" target="_blank" rel="noopener">공식 출처 보기 ↗</a>'));
     shown++;
   }
   msg.textContent=done===plans.length?shown+'개 행정지명에 표시 · 사업경계·실제 도로 노선은 공식 지형도에서 확인':shown+'개 표시 중…';
  });
 });
}
function installLayer(){
 document.getElementById('ap1xMapLazy')?.remove();
 if(document.getElementById('ap1xMapBtn'))return;
 const wrap=document.querySelector('.mapwrap');if(!wrap)return;
 const L=[['rail','철도 예정역'],['redevelop','정비사업'],['land','3기 신도시·택지'],['road','도로 사업']];
 let cur='',msg='';
 const btn=document.createElement('button');btn.type='button';btn.id='ap1xMapBtn';btn.className='ap1x-mapbtn';wrap.appendChild(btn);
 const label=()=>{const t=L.find(x=>x[0]===cur);btn.textContent=t?'호재: '+t[1]:'호재 지도';btn.classList.toggle('on',!!t);};
 const pick=v=>{
  cur=cur===v?'':v;
  const panel=document.getElementById('ap1xLayerPanel'),s=panel&&panel.querySelector('p');
  if(panel)panel.querySelectorAll('.ap1x-chips button').forEach(b=>b.classList.toggle('on',b.dataset.v===cur));
  label();
  if(!cur){wipeMap();msg='';if(s)s.textContent='보고 싶은 호재를 고르세요. 다시 누르면 꺼져요.';return;}
  if(cur==='land'||cur==='road'){wipeMap();geoProjects(cur,s||document.createElement('p'));return;}
  const n=layer(cur);if(!dcl&&window.kakao?.maps){dcl=true;kakao.maps.event.addListener(map,'idle',declutter);}setTimeout(declutter,0);msg=cur==='rail'?n+'곳 표시 · 개통 시점·출구 위치는 공식 고시로 확인':n+'개 단지 · 이 가격대에서 추진 단계가 확인된 곳만 · 색이 진할수록 진행이 빠름';if(s)s.textContent=msg;
 };
 const open=()=>{
  const panel=document.createElement('div');panel.id='ap1xLayerPanel';panel.className='ap1x-layerbox';
  panel.innerHTML='<div class="ap1x-lh">교통·개발 호재<button type="button" aria-label="닫기">✕</button></div><div class="ap1x-chips">'
   +L.map(x=>'<button type="button" data-v="'+x[0]+'"'+(x[0]===cur?' class="on"':'')+'>'+x[1]+'</button>').join('')
   +'</div><p>'+(cur?(msg||'표시 중'):'보고 싶은 호재를 고르세요. 다시 누르면 꺼져요.')+'</p>';
  wrap.appendChild(panel);
  panel.querySelector('.ap1x-lh button').onclick=()=>panel.remove();
  panel.querySelectorAll('.ap1x-chips button').forEach(b=>b.onclick=()=>pick(b.dataset.v));
 };
 btn.onclick=()=>{const old=document.getElementById('ap1xLayerPanel');if(old)old.remove();else open();};
 label();
}
function updateDx(d,j,body){
  if(!body||!body.isConnected||!j)return;
  const all=(j.lc||[]).filter(t=>t&&t[2]>0).sort((a,b)=>a[0]-b[0]);
  const unit=[...body.querySelectorAll('section[data-ap1x="1"]')].find(e=>e.querySelector('h3')?.textContent?.startsWith('전체 평형별 시세'));
  if(unit&&all.length){
    const rows=all.map(t=>{
      const inb=CAPT===35?t[2]>=300000:t[2]>CAPLO&&t[2]<=CAPHI;
      return '<div class="ap1x-row"><div><b>'+t[1]+'평'+(inb?' <span style="font-size:11px;color:var(--primary-soft-fg)">예산 안</span>':'')+'</b>'
      +'<small>전용 '+t[0]+'㎡ · 평당 '+Math.round(t[2]/t[1]).toLocaleString()+'만 · 12개월 '+(t[3]||0)+'건</small></div>'
      +'<span style="margin-left:auto;font-weight:750;font-size:14px">'+eok(t[2])+'</span><button type="button" data-ap1x-dxarea="'+t[0]+'">차트</button></div>';
    }).join('');
    unit.innerHTML='<h3>전체 평형별 시세 <small>누르면 실거래 차트</small></h3>'+rows;
    unit.querySelectorAll('[data-ap1x-dxarea]').forEach(b=>b.onclick=()=>{
      const want=String(b.dataset.ap1xDxarea);
      const chip=[...body.querySelectorAll('.dxbox .dxa')].find(c=>String(c.dataset.v)===want);
      const selectArea=body.querySelector('.dxbox .dxarea');
      if(chip)chip.click();
      else if(selectArea&&[...selectArea.options].some(o=>o.value===want)){selectArea.value=want;selectArea.dispatchEvent(new Event('change',{bubbles:true}));}
      if(chip||selectArea){
        (body.querySelector('.dxbox .dxc')||body.querySelector('.dxbox'))?.scrollIntoView({block:'center',behavior:'smooth'});
      }
    });
  }
  const cx=j.cx;
  const building=[...body.querySelectorAll('section[data-ap1x="1"]')].find(e=>e.querySelector('h3')?.textContent?.startsWith('단지 기본정보'));
  if(building&&cx&&cx.length>=3){
    const t=building.querySelector('dl.facts');
    if(t){
      const row=(lbl,val)=>{let r=[...t.children].find(x=>(x.querySelector('dt')?.firstChild?.textContent||'').trim()===lbl);if(!r){r=document.createElement('div');r.innerHTML='<dt>'+lbl+'</dt><dd></dd>';t.appendChild(r);}const dd=r.querySelector('dd');dd.textContent=val;dd.classList.remove('ap1x-missing');};
      if(cx[0])row('세대수',Number(cx[0]).toLocaleString()+'세대');
      const dstr=String(cx[2]||'');if(/^\d{8}$/.test(dstr))row('준공',dstr.slice(0,4)+'.'+dstr.slice(4,6));
      if(cx[1])row('용적률',Math.round(cx[1])+'%');
    }
  }
}
window.AP1X={detail,installLayer,layer,onDx:updateDx};
installLayer();
})();

