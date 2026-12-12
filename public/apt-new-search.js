(function(){
 if(window.aptDiscoverNew)return;
 let pending;
 const memo=new Map();
 const fmt=n=>(n/10000).toLocaleString('ko-KR',{maximumFractionDigits:2})+'억';
 window.aptDiscoverNew=function(out,query){
  if(!out||!out.isConnected)return;
  if(pending)clearTimeout(pending);
  const q=String(query||'').trim();if(q.length<3)return;
  const paint=j=>{
   if(!out.isConnected)return;
   out.replaceChildren();
   if(!j.results?.length){out.textContent=j.partial?'신규 단지 일부 확인 불가 · 다시 검색해 주세요.':'공식 단지 목록에서도 확인되지 않았습니다.';return;}
   const title=document.createElement('strong');title.textContent='공식 단지 정보 · 순위 별도';out.append(title);
   for(const r of j.results){
    const row=document.createElement('article');row.style.cssText='padding:10px 0;border-bottom:1px solid var(--border-soft)';
    const h=document.createElement('b');h.textContent=r.name;row.append(h);
    const p=document.createElement('div');p.textContent=[r.area,r.units+'세대',r.year?r.year+'년':null].filter(Boolean).join(' · ');row.append(p);
    const note=document.createElement('div');note.textContent='이 검색 결과는 추천 순위와 별도로 제공됩니다.';row.append(note);
    if(r.prices?.length){const prices=document.createElement('div');prices.textContent='매매 실거래 기반 참고 시세: '+r.prices.slice(0,4).map(x=>x.py+'평 '+fmt(x.price)).join(' / ');row.append(prices);}
    if(r.rights?.length){const box=document.createElement('div');box.style.cssText='margin:6px 0;color:var(--text-secondary);font-size:12px';const heading=document.createElement('b');heading.textContent='입주권 거래 참고 (일반 매매 시세·순위 미반영)';box.append(heading);for(const t of r.rights){const line=document.createElement('div');line.textContent='전용 '+Math.round(t.area)+'㎡ · '+fmt(t.price)+' · '+t.date;box.append(line);}row.append(box);}
    const link=document.createElement('a');if(/^https:\/\//.test(r.sourceUrl||'')){link.href=r.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';link.textContent=r.source;row.append(link);}
    out.append(row);
   }
   if(j.partial){const p=document.createElement('small');p.textContent='일부 지역 조회 미완료';out.append(p);}
  };
  const cached=memo.get(q);if(cached){paint(cached);return;}
  pending=setTimeout(async()=>{
   if(!out.isConnected)return;
   out.textContent='신규·미평가 단지 확인 중…';
   try{const r=await fetch('/api/apt-new?q='+encodeURIComponent(q));if(!r.ok)throw Error();const j=await r.json();if(!j.partial)memo.set(q,j);paint(j);}
   catch{if(out.isConnected)out.textContent='신규 단지 자료 조회 실패 · 다시 검색해 주세요.';}
  },550);
 };
})();