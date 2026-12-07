(function(){const style=document.createElement('style');style.id='apt-map-tool-style';style.textContent=".mapwrap :is(#ap1xMapLazy,#ap1xMapBtn,#apt2MapLazy,#apt2Launcher,#aptMarketBtn){position:absolute!important;right:12px!important;display:flex!important;align-items:center;justify-content:flex-start;gap:7px;min-width:102px;min-height:42px;padding:8px 10px!important;border-radius:10px!important;background:var(--bg)!important;color:var(--text)!important;border:1px solid var(--border)!important;box-shadow:0 2px 9px rgba(0,0,0,.16)!important;font-size:13px!important;font-weight:740!important;line-height:1.1;white-space:nowrap;cursor:pointer}.mapwrap :is(#ap1xMapLazy,#ap1xMapBtn){top:92px!important;--tool-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.9%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M12%203l2.4%205.6L20%2011l-5.6%202.4L12%2019l-2.4-5.6L4%2011l5.6-2.4L12%203ZM19%203v4m-2-2h4%22%2F%3E%3C%2Fsvg%3E\")}.mapwrap :is(#apt2MapLazy,#apt2Launcher){top:140px!important;--tool-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.9%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M4%206h16M4%2012h16M4%2018h16M8%203v6M15%209v6M10%2015v6%22%2F%3E%3C%2Fsvg%3E\")}.mapwrap :is(#aptMarketBtn){top:188px!important;--tool-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.9%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M4%204v16h16M7%2015l4-5%204%203%205-6m-5%200h5v5%22%2F%3E%3C%2Fsvg%3E\")}.mapwrap :is(#ap1xMapLazy,#ap1xMapBtn,#apt2MapLazy,#apt2Launcher,#aptMarketBtn)::before{content:\"\";display:block;flex:none;width:20px;height:20px;background:var(--primary-soft-fg);-webkit-mask:var(--tool-icon) center/contain no-repeat;mask:var(--tool-icon) center/contain no-repeat}.mapwrap :is(#ap1xMapLazy,#ap1xMapBtn,#apt2MapLazy,#apt2Launcher,#aptMarketBtn):is(:hover,:focus-visible,[aria-pressed=true]){border-color:var(--primary)!important;background:var(--primary-soft-bg)!important;color:var(--primary-soft-fg)!important}.mapwrap :is(#ap1xMapLazy,#ap1xMapBtn,#apt2MapLazy,#apt2Launcher,#aptMarketBtn):disabled{opacity:.65;cursor:wait}";document.head.append(style);})();

(function(){
const label=document.getElementById('aptVisitors'),key='aptVisitSnapV2',day=Math.floor((Date.now()+32400000)/86400000);
const show=(today,total)=>{label.textContent='방문 오늘 '+today+' · 누적 '+total;};
try{const cached=JSON.parse(localStorage.getItem(key));if(cached?.d===day)show(cached.t,cached.a);}catch{}
fetch('/api/apt-visit',{method:'POST'}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(j=>{
  if(!Number.isFinite(j.t)||!Number.isFinite(j.a))throw Error();
  show(j.t,j.a);try{localStorage.setItem(key,JSON.stringify({t:j.t,a:j.a,d:day}));}catch{}
}).catch(()=>{if(label.textContent==='방문자 집계 중')label.textContent='방문 집계 확인 중';});
})();

(function(){let p;window.aptLoadMarket=()=>window.APTMarket?Promise.resolve(window.APTMarket):p||(p=new Promise((ok,fail)=>{const s=document.createElement('script');s.src='/apt-market.js?v=3';s.onload=()=>{if(window.APTMarket)ok(window.APTMarket);else{p=null;fail(Error('시장차트 초기화 실패'));}};s.onerror=()=>{p=null;s.remove();fail(Error('시장차트 로드 실패'));};document.head.append(s);}));
function install(){const a=document.getElementById('apt2MapLazy');if(!a||document.getElementById('aptMarketBtn'))return;const b=a.cloneNode(false);b.id='aptMarketBtn';b.textContent='시장차트';b.style.top='190px';b.onclick=()=>{if(!document.body.dataset.aptReadyMs){alert('지도 자료가 준비된 후 다시 열어 주세요.');return;}b.disabled=true;window.aptLoadMarket().then(m=>m.open()).catch(()=>alert('시장차트 로드 실패. 다시 시도해 주세요.')).finally(()=>b.disabled=false);};a.after(b);}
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
