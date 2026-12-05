(function(){
var e=document.getElementById('aptVisitors'),v=Math.random().toString(36).slice(2),k='aptVisitSnap',d=Math.floor((Date.now()+32400000)/86400000),p;
function show(t,a){e.textContent='방문 오늘 '+t+' · 누적 '+a}
try{p=JSON.parse(localStorage.getItem(k));if(p&&p.a>=600){if(p.d===d)show(p.t,p.a);else e.textContent='방문 오늘 집계 중 · 누적 '+p.a}v=localStorage.aptVid||(localStorage.aptVid=v)}catch(x){}
fetch('/api/apt-visit',{method:'POST',body:JSON.stringify({v})}).then(r=>r.json()).then(j=>{if(j.t>=0&&j.a>=600){show(j.t,j.a);try{localStorage.setItem(k,JSON.stringify({t:j.t,a:j.a,d}))}catch(x){}}}).catch(()=>{});
})();

(function(){let p;window.aptLoadMarket=()=>window.APTMarket?Promise.resolve(window.APTMarket):p||(p=new Promise((ok,fail)=>{const s=document.createElement('script');s.src='/apt-market.js?v=2';s.onload=()=>{if(window.APTMarket)ok(window.APTMarket);else{p=null;fail(Error('시장차트 초기화 실패'));}};s.onerror=()=>{p=null;s.remove();fail(Error('시장차트 로드 실패'));};document.head.append(s);}));
function install(){const a=document.getElementById('apt2MapLazy');if(!a||document.getElementById('aptMarketBtn'))return;const b=a.cloneNode(false);b.id='aptMarketBtn';b.textContent='시장차트';b.style.top='190px';b.onclick=()=>{if(!document.body.dataset.aptReadyMs){alert('지도 자료가 준비된 후 다시 열어 주세요.');return;}b.disabled=true;window.aptLoadMarket().then(m=>m.open()).catch(()=>alert('시장차트 로드 실패. 다시 시도해 주세요.')).finally(()=>b.disabled=false);};a.after(b);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();})();
