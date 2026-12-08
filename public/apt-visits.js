(function(){
  if (!window.aptVisitRefresh) {
    const key='aptVisitSnapV3';
    let pending, pendingDay;
    const day=()=>Math.floor((Date.now()+32400000)/86400000);
    const show=(j)=>{const el=document.getElementById('aptVisitors');if(el)el.textContent='Today '+j.t+' · Total '+j.a;};
    const valid=j=>Number.isFinite(j?.t)&&Number.isFinite(j?.a);
    window.aptVisitRefresh=function(){
      const d=day();
      try{const j=JSON.parse(localStorage.getItem(key));if(j?.d===d&&valid(j))show(j);}catch{}
      if(!pending||pendingDay!==d){
        pendingDay=d;
        pending=fetch('/api/apt-visit',{method:'POST',keepalive:true}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(j=>{
          if(!valid(j))throw Error();
          try{localStorage.setItem(key,JSON.stringify({t:j.t,a:j.a,d}));}catch{}
          return j;
        }).catch(()=>{pending=null;return null;});
      }
      return pending.then(j=>{
        if(j)show(j);
        else{const el=document.getElementById('aptVisitors');if(el&&el.textContent==='방문자 집계 중')el.textContent='방문 집계 확인 중';}
      });
    };
  }
  window.aptVisitRefresh();
})();
