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
