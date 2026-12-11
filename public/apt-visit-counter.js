(function(){if(window.aptVisitRefresh){window.aptVisitRefresh();return;}const s=document.createElement('script');s.src='/apt-visits.js?v=1';document.head.append(s);})();

(function(){let p;window.aptLoadMarket=()=>window.APTMarket?Promise.resolve(window.APTMarket):p||(p=new Promise((ok,fail)=>{const s=document.createElement('script');s.src='/apt-market.js?v=5';s.onload=()=>{if(window.APTMarket)ok(window.APTMarket);else{p=null;fail(Error('시장차트 초기화 실패'));}};s.onerror=()=>{p=null;s.remove();fail(Error('시장차트 로드 실패'));};document.head.append(s);}));
function install(){const a=document.getElementById('apt2MapLazy');if(!a||document.getElementById('aptMarketBtn'))return;const b=a.cloneNode(false);b.id='aptMarketBtn';b.textContent='시장차트';b.onclick=()=>{if(!document.body.dataset.aptReadyMs){alert('지도 자료가 준비된 후 다시 열어 주세요.');return;}b.disabled=true;window.aptLoadMarket().then(m=>m.open()).catch(()=>alert('시장차트 로드 실패. 다시 시도해 주세요.')).finally(()=>b.disabled=false);};a.after(b);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();})();

(function(){
let loading;
window.aptLoadMap=key=>loading||(loading=new Promise((resolve,reject)=>{
  const box=document.getElementById('keymsg');
  box.style.display='flex';box.textContent='지도 불러오는 중…';
  const script=document.createElement('script');
  const timeout=setTimeout(failed,10_000);
  let settled=false;
  function failed(){
    if(settled)return;settled=true;clearTimeout(timeout);script.remove();loading=null;
    box.textContent='지도를 불러오지 못했습니다. ';
    const retry=document.createElement('button');retry.type='button';retry.textContent='다시 시도';box.append(retry);
    reject(new Error('Map SDK unavailable'));
  }
  function ready(){if(settled)return;settled=true;clearTimeout(timeout);box.style.display='none';resolve();}
  const init=()=>window.kakao?.maps?.load?window.kakao.maps.load(ready):failed();
  if(window.kakao?.maps?.load){init();return;}
  script.src='https://dapi.kakao.com/v2/maps/sdk.js?appkey='+encodeURIComponent(key)+'&libraries=services&autoload=false';
  script.onload=init;script.onerror=failed;document.head.append(script);
}));
dispatchEvent(new Event('aptmap-loader'));
})();

/* Start the requested real map before the preview API or scoring bundles finish. */
;(function(){
function start(){
 const q=new URLSearchParams(location.search),lat=Number(q.get('vlat')),lng=Number(q.get('vlng')),level=Number(q.get('vlevel'))||6;
 if(location.hash||q.has('q')||!q.has('vlat')||!q.has('vlng')||lat<=36.85||lat>=38.3||lng<=126.3||lng>=127.95)return;
 const el=document.getElementById('map'),sdk=document.querySelector('link[href*="maps/sdk.js"]');
 if(!el||!sdk||window.__preMap||window.__aptEngineMap)return;
 const key=new URL(sdk.href).searchParams.get('appkey');if(!key)return;
 window.aptLoadMap(key).then(()=>{
  if(window.__preMap||window.__aptEngineMap||!el.isConnected)return;
  const map=new kakao.maps.Map(el,{center:new kakao.maps.LatLng(lat,lng),level:Math.max(1,Math.min(14,level))});let moved=false,settled=false;
  const mark=()=>{moved=true;},zoom=()=>{if(settled)mark();},idle=()=>{settled=true;};
  kakao.maps.event.addListener(map,'dragstart',mark);kakao.maps.event.addListener(map,'zoom_changed',zoom);kakao.maps.event.addListener(map,'idle',idle);
  window.__preMap={map,early:true,moved:()=>moved,clear(){kakao.maps.event.removeListener(map,'dragstart',mark);kakao.maps.event.removeListener(map,'zoom_changed',zoom);kakao.maps.event.removeListener(map,'idle',idle);}};
 }).catch(()=>{});
}
if(document.getElementById('map'))start();else if(document.readyState==='loading'){const obs=new MutationObserver(()=>{if(document.getElementById('map')){obs.disconnect();start();}});obs.observe(document.body||document.documentElement,{childList:true,subtree:true});document.addEventListener('DOMContentLoaded',()=>{obs.disconnect();start();},{once:true});}
})();
