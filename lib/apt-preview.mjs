// 첫 화면 미리보기(2026.11.11): 휴대폰이 수천 개 평형 점수를 다 계산할 때까지(5~10초) 빈 화면이던 문제.
// 서버가 같은 코드·같은 데이터로 한 번 계산한 기본 목록 HTML을 미리 내려주고, 휴대폰 계산이 끝나면 그 결과로 교체한다.
// 순위 규칙은 브라우저와 100% 같은 코드(apt-assets)를 그대로 실행하므로 따로 관리할 산식이 없다.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

export function previewHTML(publicDir, cap, inject = {}) {
  const noop = () => {};
  const mkEl = () => ({ style: {}, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    addEventListener: noop, setAttribute: noop, removeAttribute: noop, hasAttribute: () => false, getAttribute: () => '',
    scrollIntoView: noop, insertAdjacentHTML: noop, remove: noop, before: noop, after: noop, focus: noop, blur: noop, querySelector: () => null, querySelectorAll: () => [], appendChild: noop, append: noop, innerHTML: '', textContent: '' });
  const els = new Map();
  const get = s => { const k = String(s).replace(/^#/, ''); if (!els.has(k)) els.set(k, mkEl()); return els.get(k); };
  const c = {
    console: { log: noop, warn: noop, info: noop, error: noop }, URL, URLSearchParams, performance,
    location: { search: `?cap=${cap}&ok=1`, href: `https://aptmap-kr.vercel.app/?cap=${cap}`, pathname: '/', hash: '' },
    history: { replaceState: noop, pushState: noop },
    localStorage: { getItem: () => null, setItem: noop }, sessionStorage: { getItem: () => null, setItem: noop },
    setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop, requestAnimationFrame: noop, cancelAnimationFrame: noop,
    addEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop }), innerHeight: 800, innerWidth: 1280,
    fetch: () => new Promise(noop),
    document: { getElementById: get, querySelector: get, querySelectorAll: () => [], createElement: mkEl, documentElement: mkEl(), head: mkEl(), body: mkEl(), scripts: [], addEventListener: noop, title: '' },
  };
  c.window = c; c.parent = c; c.self = c; vm.createContext(c);

  // The deployed fast HTML uses a generated, minified manifest loader (no "var F=").
  // Initialize CAPT from the editable source loader, then execute the exact bundled
  // data assets used in the browser so Richgo corrections and ranks stay in sync.
  const html = fs.readFileSync(path.join(publicDir, 'apt-map.html'), 'utf8');
  const boot = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('var F='));
  if (!boot) throw new Error('source loader not found');
  const sourceFiles = [];
  c.document.write = s => { for (const m of s.matchAll(/src="([^"]+)"/g)) sourceFiles.push(m[1]); };
  vm.runInContext(boot, c);
  const built = JSON.parse(fs.readFileSync(path.join(publicDir, 'apt-assets', 'manifest.json'), 'utf8'));
  const files = built.manifest?.[cap] ?? sourceFiles;
  if (!files.length) throw new Error('empty preview manifest');
  for (const f of files) {
    if (f === 'apt-geo.js') { c.GEOFIX = inject.geo ?? {}; continue; }
    if (f === 'apt-live.js' || f === 'apt-live6.js') { Object.assign(c, inject.live); continue; }
    let code = fs.readFileSync(path.join(publicDir, f), 'utf8');
    // 메인 스크립트는 화면 시작(바텀시트·지도 초기화) 앞까지만: 계산과 목록 그리기 함수까지 실행
    if (code.includes('function recompute()')) code = code.split('let qT=null;')[0] + '\nvar inMetroP=(la,ln)=>la>36.85&&la<38.3&&ln>126.3&&ln<127.95;';
    vm.runInContext(code, c, { filename: f });
  }
  if (inject.schoolKeys) return JSON.parse(vm.runInContext(
    'JSON.stringify([...new Set([...PICKS,...D].map(d=>d.n+"|"+d.area))])', c));
  vm.runInContext('updatePins=()=>{}; recompute();', c);
  const searchRows = () => JSON.parse(vm.runInContext(
    'JSON.stringify(ORDER.map(d=>[publicComplexName(d),d.area,d.py,d.p,d.cxKey]))', c));
  if (inject.searchOnly) return searchRows();
  vm.runInContext('renderList(true);', c);
  const out = get('body').innerHTML;
  if (!out || !out.includes('class="row"')) throw new Error('empty preview');
  if (inject.withLeader) {
    const match = /<article class="row"[^>]* data-i="(\d+)"/.exec(out);
    const index = match ? Number(match[1]) : -1;
    c.leaderIndex = index;
    const leader = JSON.parse(vm.runInContext(`JSON.stringify((() => {
      const d = D[leaderIndex];
      if (!d) return null;
      const g = GEO[gkey(d)] || {};
      return { cap: CAPT, name: publicComplexName(d), area: d.area, py: d.py,
        price: cashOf(d), lat: d.lat || g.lat || null, lng: d.lat ? d.lng : g.lng || null,
        key: d.cxKey + '|' + d.py, asOf: window.LIVEP_AT || null };
    })())`, c));
    return leader;
  }
  if (!inject.withPins) return out;
  // 지도 핀(2026.11.11): 브라우저 renderMap과 같은 순서(점수 높은 순, 같은 단지는 한 번)·같은 좌표 규칙
  const pins = JSON.parse(vm.runInContext(`(()=>{ const idx=D.map((d,i)=>i).sort((a,b)=>D[b].score-D[a].score), seen=new Set(), out=[];
    for(const i of idx){ const d=D[i]; if(!visible(d,false)) continue; const k=complexRankKey(d); if(seen.has(k)) continue;
      const g=GEO[gkey(d)]; const lat=d.lat||(g&&g.lat), lng=d.lat?d.lng:(g&&g.lng); if(!lat||!inMetroP(lat,lng)) continue;
      seen.add(k); out.push([+lat.toFixed(5),+lng.toFixed(5),d.rank,short(cashOf(d)),d.s||'',d.tier.c]); if(out.length>=${PIN_MAX}) break; }
    return JSON.stringify(out); })()`, c));
  // 처음 보이는 범위: 브라우저 init과 같이 위치가 있는 모든 단지를 담는 범위(핀 수 제한과 무관) — 계산 끝나고 지도가 튀지 않게
  const bounds = JSON.parse(vm.runInContext(`(()=>{ let a=90,b=180,c2=-90,d2=-180; for(const d of D){ const g=GEO[gkey(d)]; const la=d.lat||(g&&g.lat), ln=d.lat?d.lng:(g&&g.lng); if(!la||!inMetroP(la,ln)) continue; a=Math.min(a,la); b=Math.min(b,ln); c2=Math.max(c2,la); d2=Math.max(d2,ln); } return JSON.stringify(a<90?[a,b,c2,d2]:null); })()`, c));
  if (bounds) pins.bounds = bounds;
  return { html: out, pins, key: vm.runInContext('KAKAO_JS_KEY', c), searchRows: inject.withSearch === false ? undefined : searchRows() };
}
const PIN_MAX = 1500;

// 브라우저에서 바로 실행되는 작은 스크립트로 감싼다. 이미 진짜 목록이 그려졌으면 아무것도 안 함
export function previewScript(bodyHTML, pins = null, key = '') {
  // id=aptLoading 유지: 자료 불러오기 실패 시 기존 오류 문구가 이 자리에 뜸. 계산 전엔 눌러도 반응 없게(data-pre는 render()가 지움)
  const note = '<style>#body[data-pre] button,#body[data-pre] select,#body[data-pre] details{pointer-events:none}#body[data-pre] .rk{visibility:hidden}</style>'
    + '<div id="aptLoading" class="inline-note" role="status" style="margin:12px 16px 0">예비 목록 · 가격과 순위를 확인 중입니다</div>';
  return `(function(){try{var b=document.getElementById('body');if(!b||!document.getElementById('aptLoading'))return;`
    + `if(location.hash||/[?&]q=/.test(location.search))return;`
    + `b.setAttribute('data-pre','');b.style.cursor='progress';b.innerHTML=${JSON.stringify(note + bodyHTML)};
var activate=function(e){if(!b.hasAttribute('data-pre')||e.target.closest('button, a:not(.row h3 a)'))return;
if(e.type==='keydown'&&e.key!=='Enter'&&e.key!==' ')return;
var row=e.target.closest('[data-preview-key]');if(!row)return;e.preventDefault();
window.__aptPreviewTarget=row.dataset.previewKey;
document.getElementById('aptLoading').textContent=row.querySelector('h3').textContent+' 상세 준비 중…';};
b.addEventListener('click',activate);b.addEventListener('keydown',activate);
}catch(e){}})();`
    + (pins && pins.length && key ? pinScript(pins, key) : '');
}

// 지도 미리보기: 카카오 지도를 먼저 띄우고 서버가 계산한 핀을 브라우저와 같은 겹침 규칙으로 표시.
// 계산이 끝나면 본 화면이 같은 지도(window.__preMap.map)를 이어받고 미리보기 핀은 지움 — 지도가 다시 그려지거나 튀지 않음
function pinScript(pins, key) {
  return `;(function(){try{
var P=${JSON.stringify(pins)},BB=${JSON.stringify(pins.bounds || null)},K=${JSON.stringify(key)},sp=new URLSearchParams(location.search);
if(location.hash||sp.has('q')||(window.__preMap&&!window.__preMap.early))return;
var lat=Number(sp.get('vlat')),lng=Number(sp.get('vlng')),level=Number(sp.get('vlevel')),saved=sp.has('vlat')&&sp.has('vlng')&&lat>36.85&&lat<38.3&&lng>126.3&&lng<127.95;
var el=document.getElementById('map');if(!el)return;
var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});};
function go(){
 if(window.__aptEngineMap||(window.__preMap&&!window.__preMap.early))return;
 var early=window.__preMap,mob=matchMedia('(max-width:767px)').matches,map=early?early.map:new kakao.maps.Map(el,{center:new kakao.maps.LatLng(saved?lat:37.45,saved?lng:127.0),level:saved?Math.max(1,Math.min(14,level||6)):9}),ovs=[],moved=!!(early&&early.moved()),pos=P.map(function(p){return new kakao.maps.LatLng(p[0],p[1]);});if(early)early.clear();
 var B=new kakao.maps.LatLngBounds();if(BB){B.extend(new kakao.maps.LatLng(BB[0],BB[1]));B.extend(new kakao.maps.LatLng(BB[2],BB[3]));}else pos.forEach(function(x){B.extend(x);});if(!saved&&pos.length)map.setBounds(B,60,40,mob?150:40,40);
 function draw(){var pr=map.getProjection(),W=el.clientWidth,H=el.clientHeight,far=map.getLevel()>8,pw=far?112:128,ph=far?30:42,placed=[],cand=0,n=0;
  ovs.forEach(function(o){o.setMap(null);});ovs=[];
  for(var i=0;i<P.length;i++){var q=pr.containerPointFromCoords(pos[i]);if(!(q.x>=pw/2+3&&q.x<=W-pw/2-3&&q.y>=ph+6&&q.y<=H+6))continue;cand++;
   if(!((!far||cand<=300)&&n<400))continue;var r=[q.x-pw/2,q.y-ph-6,q.x+pw/2,q.y-6],hit=false;
   for(var j=0;j<placed.length;j++){var t=placed[j];if(r[0]<t[2]&&r[2]>t[0]&&r[1]<t[3]&&r[3]>t[1]){hit=true;break;}}if(hit)continue;placed.push(r);n++;
   var d=document.createElement('div');d.className='mk'+(far?' far':'');d.style.setProperty('--chip',P[i][5]);
   d.innerHTML='<div><span class="sc">'+P[i][2].toLocaleString()+'위</span><span><b>'+P[i][3]+'</b><small>'+esc(P[i][4])+'</small></span></div>';
   var o=new kakao.maps.CustomOverlay({position:pos[i],content:d,xAnchor:0,yAnchor:0,zIndex:P.length-i});o.setMap(map);ovs.push(o);}
  var c=document.getElementById('mapcount');if(c)c.textContent='순위 불러오는 중';}
 var off=function(){moved=true;};kakao.maps.event.addListener(map,'dragstart',off);kakao.maps.event.addListener(map,'zoom_changed',function(){if(window.__preMapSettled)moved=true;});
 kakao.maps.event.addListener(map,'idle',function(){window.__preMapSettled=true;if(window.__preMap&&window.__preMap.live)draw();});
 window.__preMap={map:map,live:true,moved:function(){return moved;},clear:function(){this.live=false;ovs.forEach(function(o){o.setMap(null);});ovs=[];kakao.maps.event.removeListener(map,'dragstart',off);}};
 draw();
}
function start(){window.aptLoadMap(K).then(go,function(){});}
if(window.aptLoadMap)start();else addEventListener('aptmap-loader',start,{once:true});
}catch(e){}})();`;
}
