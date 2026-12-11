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
      seen.add(k); out.push([+lat.toFixed(5),+lng.toFixed(5),d.rank,short(cashOf(d)),d.s||'',d.tier.c,d.cxKey+'|'+d.py]); if(out.length>=${PIN_MAX}) break; }
    return JSON.stringify(out); })()`, c));
  // 처음 보이는 범위: 브라우저 init과 같이 위치가 있는 모든 단지를 담는 범위(핀 수 제한과 무관) — 계산 끝나고 지도가 튀지 않게
  const bounds = JSON.parse(vm.runInContext(`(()=>{ let a=90,b=180,c2=-90,d2=-180; for(const d of D){ const g=GEO[gkey(d)]; const la=d.lat||(g&&g.lat), ln=d.lat?d.lng:(g&&g.lng); if(!la||!inMetroP(la,ln)) continue; a=Math.min(a,la); b=Math.min(b,ln); c2=Math.max(c2,la); d2=Math.max(d2,ln); } return JSON.stringify(a<90?[a,b,c2,d2]:null); })()`, c));
  if (bounds) pins.bounds = bounds;
  const early = inject.withEarly ? JSON.parse(vm.runInContext(`JSON.stringify({
    single:!!(window.APT_M3&&CAPT>6), cap:CAPT, asOf:window.LIVEP_AT||ASOF||null,
    menus:{pb:PB,size:SIZES,age:AGES},
    rows:ORDER.map(d=>{const g=GEO[gkey(d)]||{},t=(d.types||[]).find(x=>x.py===d.py)||{}, ev=priceEv(d);
      return [d.cxKey+'|'+d.py,publicComplexName(d),d.area,d.py,d.p,cashOf(d),d.rank,d.score,d.year,unitN(d),d.cur?.n||'',d.tier.k,[townOf(d),g.scn||'',d.n===publicComplexName(d)?'':d.n].filter(Boolean).join(' '),d.lat||g.lat||null,d.lat?d.lng:g.lng||null,complexRankKey(d)===d.cxKey?null:complexRankKey(d),!!d.m3?.price?.warn,ev?[ev.n,ev.n3,ev.last]:null,d.reg==='free',t.tradeKey||d.liveKey||null,d.opt?.kind||null];
    })
  })`,c)) : null;
  if(early){const dict=[],ids=new Map();for(const r of early.rows)for(const i of [0,1,2,10,11,12,15,19,20])if(typeof r[i]==='string'){if(!ids.has(r[i])){ids.set(r[i],dict.length);dict.push(r[i]);}r[i]=ids.get(r[i]);}early.dict=dict;}
  return { html: out, pins, early, key: vm.runInContext('KAKAO_JS_KEY', c), searchRows: inject.withSearch === false ? undefined : searchRows() };
}
const PIN_MAX = 1500;

// 브라우저에서 바로 실행되는 작은 스크립트로 감싼다. 이미 진짜 목록이 그려졌으면 아무것도 안 함
export function previewScript(bodyHTML, pins = null, key = '', early = null) {
  const note = '<div id="aptLoading" class="inline-note" role="status" style="margin:12px 16px 0">상세 분석을 준비하고 있습니다.</div>';
  return '(function(){try{var b=document.getElementById("body");if(!b||!document.getElementById("aptLoading"))return;var S='+JSON.stringify(early)+';if(!S)return;('+earlyBrowse.toString()+')(b,S,'+JSON.stringify(note)+');}catch(e){console.error("early apartment view",e)}})();'
    + (pins && pins.length && key ? pinScript(pins, key) : '');
}
function earlyBrowse(b,S,note){
  const q=document.getElementById('q'), clear=document.getElementById('clearSearch'), sheet=document.getElementById('sheet');
  if(!q||!sheet)return;
  const sp=new URLSearchParams(location.search);
  const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=n=>Number(n)>0?(Math.round(n/100)/100).toLocaleString('ko-KR')+'억':'—';
  if(S.dict){for(const r of S.rows)for(const i of [0,1,2,10,11,12,15,19,20])if(typeof r[i]==='number')r[i]=S.dict[r[i]];delete S.dict;}
  for(const r of S.rows)if(r[15]===null)r[15]=r[0].slice(0,r[0].lastIndexOf('|'));
  const byKey=new Map(S.rows.map(r=>[r[0],r]));
  const pick=(k,list,df)=>{const v=sp.get(k);return v&&list.some(x=>x[0]===v)?v:df;};
  const state={pb:pick('pb',S.menus.pb,'all'),size:pick('size',S.menus.size,'all'),age:pick('age',S.menus.age,'all'),sort:pick('sort',[['rank'],['rankLow']],'rank'),q:q.value||sp.get('q')||'',browse:sp.get('browse')==='1'&&!sp.get('q'),lim:50,_t:{}};
  window.__aptPreviewState=state;
  let selected=null,menu=null,expanded=!!state.q,requestId=0,frame=0;
  const active=()=>b.hasAttribute('data-pre')&&!document.body.dataset.aptReadyMs;
  const style=document.createElement('style');
  style.textContent='@media(max-width:767px){#sheet:has(#body[data-pre][data-early-expanded]){height:calc(100dvh - var(--apt-early-header,96px))!important;transform:none!important}#sheet:has(#body[data-pre]>.identity){position:fixed!important;inset:0!important;height:100dvh!important;transform:none!important;z-index:40;border-radius:0!important}#sheet:has(#body[data-pre]>.identity)>.sheet-head{display:none!important}}#sheet #body[data-pre]>.filters{display:flex!important}#body[data-pre] .early-note{font-size:11px;color:var(--text-tertiary);margin:8px 16px;line-height:1.45}#body[data-pre] .early-options{display:flex;flex-wrap:wrap;gap:5px;padding:8px 12px;border-bottom:1px solid var(--border)}#body[data-pre] .early-options button{border:1px solid var(--border);border-radius:6px;padding:8px 10px;font-size:12px;min-height:36px}#body[data-pre] .early-options button[aria-pressed=true]{color:var(--primary);border-color:var(--primary)}#body[data-pre] .row-foot .ap1-picker[aria-disabled=true]{opacity:.55;cursor:default}';
  document.head.append(style);
  b.setAttribute('data-pre','');
  const syncExpanded=()=>{sheet.style.setProperty('--apt-early-header',(document.querySelector('.masthead')?.offsetHeight||96)+'px');b.toggleAttribute('data-early-expanded',expanded);};
  function matches(r,query=true){
    const p=S.menus.pb.find(x=>x[0]===state.pb),z=S.menus.size.find(x=>x[0]===state.size),a=S.menus.age.find(x=>x[0]===state.age);
    const price=S.cap===6?r[5]:r[4],age=r[8]==null?NaN:new Date(Date.now()+32400000).getUTCFullYear()-Number(r[8]);
    if(p&&p[0]!=='all'&&!((price>p[2]||(S.cap===35&&price===300000)||(S.cap===6&&p[0]==='3'&&price<=30000))&&price<=(p[3]??Infinity)))return false;
    if(z&&z[0]!=='all'&&!(r[3]>=z[2]&&r[3]<(z[3]??Infinity)))return false;
    if(a&&a[0]!=='all'&&!(Number.isFinite(age)&&age>=a[2]&&age<=(a[3]??Infinity)))return false;
    return !query||!state.q||(r[1]+' '+r[2]+' '+r[12]+' '+r[10]).toLocaleLowerCase().includes(state.q.toLocaleLowerCase());
  }
  const scopeRows=()=>{
    let rows=S.rows.filter(r=>matches(r));
    const m=window.__preMap?.map;
    if(state.browse&&m&&window.kakao?.maps){const bounds=m.getBounds();rows=rows.filter(r=>r[13]!=null&&r[14]!=null&&bounds.contain(new kakao.maps.LatLng(r[13],r[14])));}
    return rows;
  };
  function list(reset=false){
    if(!active())return;selected=null;window.__aptPreviewTarget=null;requestId++;
    const old=b.scrollTop,rows=scopeRows(),unique=new Map();
    if(S.single)for(const r of rows){const old=unique.get(r[15]);if(!old||(state.size!=='all'&&state.sort==='rank'&&r[7]>old[7]))unique.set(r[15],r);}
    let show=S.single?[...unique.values()]:rows;
    if(S.single&&state.size!=='all'&&state.sort==='rank')show.sort((a,b)=>b[7]-a[7]||a[6]-b[6]);
    else show.sort((a,b)=>a[6]-b[6]);
    if(state.sort==='rankLow')show.reverse();
    const menus={...S.menus,sort:[['rank','추천순'],['rankLow','하위순']]};
    const controls=Object.entries(menus).map(([k,v])=>'<button type="button" class="sortsel fsel" data-early-menu="'+k+'" aria-expanded="'+String(menu===k)+'">'+E((v.find(x=>x[0]===state[k])||v[0])[1])+'</button>').join('');
    const opts=menu?'<div class="early-options">'+menus[menu].map(x=>'<button type="button" data-early-option="'+E(x[0])+'" aria-pressed="'+String(x[0]===state[menu])+'">'+E(x[1])+'</button>').join('')+'</div>':'';
    const tc={핵심:'#0066ff',유망:'#007a45',관심:'#9a5b00',탐색:'#5c616b'};
    let maxS=0;for(const r of S.rows)if(Number(r[7])>maxS)maxS=Number(r[7]);maxS=maxS||100;
    const cxN=new Set(rows.map(r=>r[15])).size;
    b.innerHTML='<div class="filters" role="group" aria-label="기본 조건">'+controls+'</div>'+opts+'<div class="count"><div class="count-info"><span>'+cxN.toLocaleString()+'개 단지 · '+rows.length.toLocaleString()+'개 평형</span>'+(S.asOf?'<small class="count-asof">기준 계약 '+E(S.asOf)+'</small>':'')+'</div></div><p class="early-note" id="aptLoading">서버 계산 순위'+(S.asOf?' · '+E(S.asOf)+' 기준':'')+' · 상세 분석 준비 중</p>'+show.slice(0,state.lim).map(r=>'<article class="row" data-preview-key="'+E(r[0])+'"><span class="rk tnum'+(r[6]<=30?' top':'')+'">'+String(r[6]).padStart(2,'0')+'</span><div style="min-width:0"><h3><a href="#'+encodeURIComponent(r[0])+'">'+E(r[1])+'</a></h3><p>'+E(r[2])+' · '+E(r[8])+'년 · '+E(r[9])+'세대'+(r[10]?' · '+E(r[10]):'')+'</p><div class="kicker"><span class="chip" style="--chip:'+(tc[r[11]]||'#5c616b')+'">'+E(r[11])+'</span></div></div><div class="px tnum"><strong'+(r[16]?' style="color:var(--up)"':'')+'>'+(r[16]?'추정 ':'')+(Math.round(r[5]/1000)/10)+'억'+'</strong><span>'+E(r[3])+'평 · '+E(r[20]||(r[18]?'비규제':'토허'))+'</span><b>'+Number(r[7]).toFixed(1)+'점</b><div class="sbar" aria-hidden="true"><i style="width:'+Math.max(0,Math.min(100,Math.round(Number(r[7])/maxS*100)))+'%"></i></div></div><div class="row-foot"><button type="button" class="ap1-picker" data-early-inert="1" aria-disabled="true">+ 비교</button></div></article>').join('')+(show.length>state.lim?'<button class="btn ghost more" type="button" data-early-more style="margin:12px;width:calc(100% - 24px)">100개 더 보기</button>':'')+(!show.length?'<div class="empty-results"><strong>일치하는 단지가 없습니다.</strong><p>검색어나 조건을 변경해 주세요.</p></div>':'');
    const cue=document.getElementById('sheetCue');if(cue){cue.dataset.count=cxN.toLocaleString();cue.textContent='목록 '+cxN.toLocaleString()+'개 펼쳐보기 ↑';}
    b.scrollTop=reset?0:old;syncExpanded();clear.hidden=!state.q;
  }
  function detail(key){
    if(!active())return;const r=byKey.get(key);if(!r)return;selected=key;menu=null;window.__aptPreviewTarget=key;const seq=++requestId;
    const e=r[17],ev=e?'최근 12개월 '+E(e[0])+'건 · 3개월 '+E(e[1])+'건'+(e[2]?' · 마지막 '+E(e[2]):''):'실거래 근거 확인 중';
    b.innerHTML='<div class="phead"><button type="button" data-early-back>‹ 목록</button><span class="tnum" style="margin-left:auto;font-size:12px;color:var(--text-tertiary)">'+E(r[6])+'위</span></div><section class="identity"><div class="cat tnum">'+E(r[6])+'위 · '+E(r[11])+' · '+E(r[2])+'</div><h2>'+E(r[1])+'</h2><div class="meta tnum"><span>'+E(r[3])+'평</span><span>'+E(r[8])+'년 준공</span><span>'+E(r[9])+'세대</span></div></section><dl class="kpis kpis--2 tnum"><div class="kpi-price"><dt>'+E(r[20]?'지금 필요한 돈':r[3]+'평 순위용 추정 시세')+'</dt><dd>'+money(r[5])+'</dd><small>'+E(r[20]||(r[18]?'비규제':'토허'))+'</small></div><div class="kpi-score"><dt>종합 평가 점수</dt><dd class="hl">'+Number(r[7]).toFixed(1)+'<i>/100</i></dd></div></dl><section class="sec"><h3>가격 근거</h3><p class="note">'+ev+'</p><p class="note">순위용 추정 시세는 실제 매물 호가와 다를 수 있습니다.'+(r[16]?' 가격 근거가 불충분해 확인이 필요합니다.':'')+'</p></section><section class="sec"><h3>단지 기본 정보</h3><dl class="facts"><div><dt>지역</dt><dd>'+E(r[2])+'</dd></div><div><dt>가까운 역</dt><dd>'+E(r[10]||'확인 중')+'</dd></div></dl></section><section class="sec"><h3>실거래 및 세부 분석</h3><p class="note" id="aptLoading">실거래 차트와 세부 평가를 준비하고 있습니다.</p><div data-early-trades></div></section>';
    b.scrollTop=0;syncExpanded();q.blur();
    if(r[19])fetch('/api/apt-dx?v=5&k='+encodeURIComponent(r[19])).then(res=>res.ok?res.json():null).then(j=>{
      if(!active()||seq!==requestId||!Array.isArray(j?.t)||!j.t.length)return;
      const out=b.querySelector('[data-early-trades]');if(!out)return;
      const rows=j.t.filter(t=>Array.isArray(t)&&Number.isFinite(t[3])&&t[3]>0).slice(-3).reverse();
      if(rows.length)out.innerHTML='<p class="note">이 단지 최근 신고 거래 (전체 평형)</p><dl class="facts">'+rows.map(t=>'<div><dt>'+E(t[0])+' · 전용 '+E(t[1])+'㎡ · '+E(t[2])+'층</dt><dd>'+money(t[3])+'</dd></div>').join('')+'</dl>';
    }).catch(()=>{});
  }
  window.aptEarlySelect=detail;
  window.aptEarlyPinAllowed=key=>{const r=byKey.get(key);return !active()||!r||matches(r,false);};
  const redraw=()=>window.__preMap?.redraw?.();
  const input=e=>{if(!active()||e.target!==q)return;e.stopImmediatePropagation();state.q=q.value.trim();state.browse=false;state.lim=50;expanded=true;menu=null;list(true);redraw();};
  const click=e=>{
    if(!active())return;const t=e.target.closest?.('button,article[data-preview-key],a');
    if(!t)return;
    if(t.id==='head'){e.preventDefault();e.stopImmediatePropagation();expanded=!expanded;syncExpanded();return;}
    if(t===clear){e.preventDefault();e.stopImmediatePropagation();q.value='';state.q='';state.browse=false;expanded=false;list(true);redraw();return;}
    if(!b.contains(t))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(t.hasAttribute('data-early-inert')||e.target.closest?.('[data-early-inert]'))return;
    if(t.hasAttribute('data-early-back')){list(true);return;}
    if(t.dataset.earlyMenu){menu=menu===t.dataset.earlyMenu?null:t.dataset.earlyMenu;expanded=true;list();return;}
    if(t.hasAttribute('data-early-option')&&menu){state[menu]=t.dataset.earlyOption;state._t[menu]=1;state.lim=50;menu=null;list(true);redraw();return;}
    if(t.hasAttribute('data-early-more')){state.lim+=100;list();return;}
    const row=t.closest('[data-preview-key]');if(row)detail(row.dataset.previewKey);
  };
  const focus=()=>{if(active()&&!selected){expanded=true;syncExpanded();}};
  const keyboard=e=>{if(!active())return;if(e.target===q&&e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();q.blur();expanded=true;syncExpanded();}};
  const idle=()=>{if(active()&&!selected&&state.browse&&!frame){frame=requestAnimationFrame(()=>{frame=0;list();});}};
  window.aptEarlyMapIdle=idle;
  window.addEventListener('click',click,true);window.addEventListener('input',input,true);window.addEventListener('keydown',keyboard,true);q.addEventListener('focus',focus);
  const observer=new MutationObserver(()=>{if(b.hasAttribute('data-pre'))return;observer.disconnect();window.removeEventListener('click',click,true);window.removeEventListener('input',input,true);window.removeEventListener('keydown',keyboard,true);q.removeEventListener('focus',focus);b.removeAttribute('data-early-expanded');style.remove();delete window.aptEarlySelect;delete window.aptEarlyPinAllowed;delete window.aptEarlyMapIdle;});
  observer.observe(b,{attributes:true,attributeFilter:['data-pre']});
  q.value=state.q;list(true);
  if(location.hash){try{detail(decodeURIComponent(location.hash.slice(1)));}catch{}}
}

// 지도 미리보기: 카카오 지도를 먼저 띄우고 서버가 계산한 핀을 브라우저와 같은 겹침 규칙으로 표시.
// 계산이 끝나면 본 화면이 같은 지도(window.__preMap.map)를 이어받고 미리보기 핀은 지움 — 지도가 다시 그려지거나 튀지 않음
function pinScript(pins, key) {
  return `;(function(){try{
var P=${JSON.stringify(pins)},BB=${JSON.stringify(pins.bounds || null)},K=${JSON.stringify(key)},sp=new URLSearchParams(location.search);
if(window.__preMap&&!window.__preMap.early)return;
var lat=Number(sp.get('vlat')),lng=Number(sp.get('vlng')),level=Number(sp.get('vlevel')),saved=sp.has('vlat')&&sp.has('vlng')&&lat>36.85&&lat<38.3&&lng>126.3&&lng<127.95;
var el=document.getElementById('map');if(!el)return;
var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});};
var rs=function(r){return r<1000?r+'위':r<10000?(r/1000).toFixed(1).replace(/\.0$/,'')+'k':Math.floor(r/1000)+'k+';};
function go(){
 if(window.__aptEngineMap||(window.__preMap&&!window.__preMap.early))return;
 var early=window.__preMap,mob=matchMedia('(max-width:767px)').matches,map=early?early.map:new kakao.maps.Map(el,{center:new kakao.maps.LatLng(saved?lat:37.45,saved?lng:127.0),level:saved?Math.max(1,Math.min(14,level||6)):9}),ovs=[],moved=!!(early&&early.moved()),pos=P.map(function(p){return new kakao.maps.LatLng(p[0],p[1]);});if(early)early.clear();
 var B=new kakao.maps.LatLngBounds();if(BB){B.extend(new kakao.maps.LatLng(BB[0],BB[1]));B.extend(new kakao.maps.LatLng(BB[2],BB[3]));}else pos.forEach(function(x){B.extend(x);});if(!saved&&pos.length)map.setBounds(B,60,40,mob?150:40,40);
 function draw(){var pr=map.getProjection(),W=el.clientWidth,H=el.clientHeight,lv=map.getLevel(),far=lv>8,pw=far?30:112,ph=far?24:42,placed=[],cand=0,n=0;
  var hit=function(t){for(var j=0;j<placed.length;j++){var x=placed[j];if(t[0]<x[2]&&t[2]>x[0]&&t[1]<x[3]&&t[3]>x[1])return true;}return false;};
  ovs.forEach(function(o){o.setMap(null);});ovs=[];
  for(var i=0;i<P.length;i++){if(window.aptEarlyPinAllowed&&!window.aptEarlyPinAllowed(P[i][6]))continue;var q=pr.containerPointFromCoords(pos[i]);var okB=far?(q.x>=pw/2+3&&q.x<=W-pw/2-3&&q.y>=ph/2+3&&q.y<=H-ph/2-3):(q.x>=pw/2+3&&q.x<=W-pw/2-3&&q.y>=ph+6&&q.y<=H+6);if(!okB)continue;cand++;
   if(!((!far||cand<=300)&&n<400))continue;var r=far?[q.x-pw/2,q.y-ph/2,q.x+pw/2,q.y+ph/2]:[q.x-pw/2,q.y-ph-6,q.x+pw/2,q.y-6],mode='';
   if(hit(r)){if(lv>5)continue;var b=[r[0],q.y+6,r[2],q.y+48];if(b[3]<=H&&!hit(b)){r=b;mode='below';}else{var dm=[q.x-15,q.y-12,q.x+15,q.y+12];if(dm[0]>=0&&dm[2]<=W&&dm[1]>=0&&dm[3]<=H&&!hit(dm)){r=dm;mode='dot';}else continue;}}
   placed.push(r);n++;
   var d=document.createElement('div');d.className='mk'+(far?' far c':mode==='dot'?' dot c':mode?' '+mode:'');d.style.setProperty('--chip',P[i][5]);
   d.innerHTML='<div><span class="sc">'+rs(P[i][2])+'</span><span><b>'+P[i][3]+'</b><small>'+esc(P[i][4])+'</small></span></div>';
   d.setAttribute('role','button');d.tabIndex=-1;d.onclick=(function(k){return function(e){e.stopPropagation();window.aptEarlySelect?.(k);};})(P[i][6]);d.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();this.click();}};var o=new kakao.maps.CustomOverlay({position:pos[i],content:d,xAnchor:0,yAnchor:0,zIndex:P.length-i,clickable:true});o.setMap(map);ovs.push(o);}
  var c=document.getElementById('mapcount');if(c){var s=c.querySelector('#mapcountTxt');if(s)s.textContent='순위 불러오는 중';else c.textContent='순위 불러오는 중';c.hidden=false;}}
 var off=function(){moved=true;};kakao.maps.event.addListener(map,'dragstart',off);kakao.maps.event.addListener(map,'zoom_changed',function(){if(window.__preMapSettled)moved=true;});
 kakao.maps.event.addListener(map,'idle',function(){window.__preMapSettled=true;if(window.__preMap&&window.__preMap.live){draw();window.aptEarlyMapIdle?.();}});
 window.__preMap={map:map,live:true,redraw:draw,moved:function(){return moved;},clear:function(){this.live=false;ovs.forEach(function(o){o.setMap(null);});ovs=[];kakao.maps.event.removeListener(map,'dragstart',off);}};
 draw();
}
function start(){window.aptLoadMap(K).then(go,function(){});}
if(window.aptLoadMap)start();else addEventListener('aptmap-loader',start,{once:true});
}catch(e){}})();`;
}
