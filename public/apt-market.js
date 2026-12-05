/* 아파트맵 시장차트 — 기존 추천 계산과 독립적인 읽기 전용 통계 */
(function(){
  'use strict';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num=x=>typeof x==='number'&&Number.isFinite(x)?x:null;
  const price=p=>p==null?'—':(p/10000).toLocaleString('ko-KR',{maximumFractionDigits:2})+'억';
  const fmt=x=>x==null?'—':x.toLocaleString('ko-KR');
  const pct=x=>x==null?'—':x.toFixed(1)+'%';
  const district=a=>String(a||'').trim().split(/\s+/).slice(0,-1).join(' ')||String(a||'미확인');
  const key=d=>[d.n,d.area,d.py].join('|');
  function row(d,i){
    if(!d||d.opt||num(d.p)==null||d.p<=0||num(d.py)==null)return null;
    const t=(d.types||[]).find(x=>x.py===d.py);
    const n=num(t?.n), n3=num(t?.n3);
    const known=n!=null&&n>=0&&n3!=null&&n3>=0&&n3<=n;
    const u=d.masterComplexKey?null:(d.unitsN>1?null:num(d.unitsOwn??d.units));
    let peak=null;
    try{ const r=pkR(d); if(num(r)!=null&&r>0)peak=r*100; }catch(_){}
    return {i,key:key(d),name:d.n,area:d.area,region:district(d.area),py:d.py,p:d.p,n:known?n:null,n3:known?n3:null,last:t?.last||'',rate:known&&u>0?n3/u*100:null,peak,rank:num(d.rank),score:num(d.score)};
  }
  function rows(ds){
    const seen=new Map();
    ds.forEach((d,i)=>{const r=row(d,i);if(!r)return;const old=seen.get(r.key);
      if(!old||(r.n??-1)>(old.n??-1))seen.set(r.key,r);
    });
    return [...seen.values()];
  }
  function eligiblePrice(r){return r.n!=null&&r.n>=5&&r.n3>0;}
  function comparable(r,all){
    return all.filter(x=>x.region===r.region&&x.py===r.py&&eligiblePrice(x));
  }
  function detail(d,ds){
    const r=row(d,-1);if(!r)return '';
    const peers=comparable(r,rows(ds));
    const rank=eligiblePrice(r)?1+peers.filter(x=>x.p>r.p).length:null;
    const rankText=rank!=null?rank+' / '+peers.length+'위':'표본 부족';
    return '<section class="sec mc-detail"><h3>시장 성적표 <small>추천 순위 미반영</small></h3><div class="mc-kpis">'
      +'<div><span>지역 내 가격 순위</span><b>'+esc(rankText)+'</b><small>'+esc(r.region)+' · '+r.py+'평 · 현재 가격대</small></div>'
      +'<div><span>최근 3개월 거래</span><b>'+fmt(r.n3)+(r.n3==null?'':'건')+'</b><small>해당 평형 · 12개월 '+fmt(r.n)+'건</small></div>'
      +'<div><span>100세대당 거래</span><b>'+pct(r.rate)+'</b><small>단지 전체 세대수 대비 해당 평형 거래</small></div>'
      +'<div><span>전고점 회복률</span><b>'+pct(r.peak)+'</b><small>21~22년 전고점 대비 시세</small></div>'
      +'</div><p class="note">가격 순위는 현재 가격대의 동일 표시 평형 중 최근 12개월 5건 이상, 3개월 1건 이상인 후보의 추정 시세 기준입니다. 시장 전체 순위가 아닙니다.</p></section>';
  }
  window.APTMarket={detail};
  const style=document.createElement('style');style.textContent="\n/* 시장차트 독립 UI */\n.mc-launch{position:absolute;z-index:6;right:12px;top:190px;background:var(--bg);color:var(--primary-soft-fg);border:1px solid var(--border);border-radius:5px;padding:8px 12px;font-size:13px;font-weight:750}\n.mc-dialog{margin:auto;width:min(760px,calc(100% - 24px));max-height:calc(100dvh - 32px);padding:0;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:12px;overflow:auto;box-shadow:var(--shadow-float)}\n.mc-dialog::backdrop{background:rgba(10,12,16,.55)}\n.mc-header{display:flex;justify-content:space-between;gap:12px;padding:22px 24px 16px;border-bottom:1px solid var(--border-soft)}\n.mc-eyebrow{font-size:12px;color:var(--text-tertiary);font-weight:650}\n.mc-header h2{font-size:26px;letter-spacing:-.05em;margin:4px 0}\n.mc-header p,.mc-summary,.mc-note{font-size:12px;color:var(--text-tertiary);line-height:1.55}\n.mc-close{align-self:flex-start;white-space:nowrap;padding:8px;color:var(--text-secondary)}\n.mc-controls{padding:12px 24px;display:grid;gap:12px}\n.mc-tabs{display:flex;gap:6px;flex-wrap:wrap}\n.mc-tabs button{padding:8px 12px;border:1px solid var(--border);border-radius:5px;font-size:13px;font-weight:650;white-space:nowrap}\n.mc-tabs button[aria-pressed=true]{background:var(--primary-soft-bg);color:var(--primary-soft-fg);border-color:var(--primary)}\n.mc-filters{display:grid;grid-template-columns:1fr 1fr;gap:8px}\n.mc-filters label{display:grid;gap:4px;font-size:12px;color:var(--text-secondary)}\n.mc-filters select{min-width:0;max-width:100%;font:inherit;color:var(--text);background:var(--bg);border:1px solid var(--border);border-radius:5px;padding:9px}\n.mc-summary,.mc-note{padding:10px 24px}\n.mc-list{padding:0 24px;color:var(--text-secondary)}\n.mc-row{width:100%;display:grid;grid-template-columns:28px minmax(0,1fr) auto;align-items:center;gap:10px;text-align:left;padding:13px 0;border-top:1px solid var(--border-soft);font-variant-numeric:tabular-nums}\n.mc-rank{color:var(--text-tertiary);font-size:14px;font-weight:750}\n.mc-main{display:grid;gap:4px;min-width:0}.mc-main strong{font-size:14px;color:var(--text);overflow-wrap:anywhere}.mc-main small{font-size:11px;color:var(--text-tertiary)}\n.mc-track{display:block;height:4px;background:var(--bg-muted);border-radius:4px;overflow:hidden}.mc-track span{display:block;height:100%;background:var(--primary);border-radius:4px}\n.mc-value{font-weight:750;white-space:nowrap;color:var(--text);font-size:15px}\n.mc-kpis{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}\n.mc-kpis>div{padding:12px;background:var(--bg-subtle);border:1px solid var(--border-soft);border-radius:5px;display:grid;gap:5px;min-width:0}\n.mc-kpis span,.mc-kpis small{font-size:11px;line-height:1.4;color:var(--text-tertiary);overflow-wrap:anywhere}\n.mc-kpis b{font-size:18px;font-variant-numeric:tabular-nums}\n@media(max-width:767px){.mc-dialog{width:100%;max-height:calc(100dvh - 18px);margin:auto 0 0;border-radius:14px 14px 0 0}.mc-header,.mc-controls,.mc-summary,.mc-note,.mc-list{padding-left:16px;padding-right:16px}.mc-tabs button{padding:8px 9px}.mc-value{font-size:13px}.mc-kpis b{font-size:17px}}\n";document.head.append(style);
  const modes={volume:{label:'거래량',unit:'최근 3개월 거래',value:r=>r.n3,format:x=>fmt(x)+'건'},
    rate:{label:'세대수 대비',unit:'단지 100세대당 해당 평형 거래',value:r=>r.rate,format:pct},
    price:{label:'가격 순위',unit:'순위용 추정 시세',value:r=>eligiblePrice(r)?r.p:null,format:price},
    peak:{label:'전고점 회복',unit:'21~22년 전고점 대비 시세',value:r=>r.peak,format:pct}};
  function ranked(data,mode,region,py){
    const m=modes[mode];let list=data.filter(r=>(!region||r.region===region)&&(!py||String(r.py)===py)&&m.value(r)!=null);
    if(mode==='volume'||mode==='rate')list=list.filter(r=>m.value(r)>0);
    return list.sort((a,b)=>m.value(b)-m.value(a)||a.key.localeCompare(b.key,'ko'));
  }
  function setup(){
    const trigger=document.getElementById('aptMarketBtn');
    if(!trigger)return;
    const dialog=document.createElement('dialog');dialog.className='mc-dialog';dialog.setAttribute('aria-labelledby','mc-title');
    dialog.innerHTML='<header class="mc-header"><div><span class="mc-eyebrow">아파트맵 / 시장 데이터</span><h2 id="mc-title">시장차트</h2><p id="mc-scope"></p></div><button type="button" class="mc-close" aria-label="시장차트 닫기">닫기 ×</button></header>'
      +'<div class="mc-controls"><div class="mc-tabs" role="group" aria-label="시장 지표">'+Object.entries(modes).map(([k,v])=>'<button type="button" data-mode="'+k+'">'+v.label+'</button>').join('')+'</div>'
      +'<div class="mc-filters"><label>지역<select id="mc-region"></select></label><label>표시 평형<select id="mc-py"></select></label></div></div>'
      +'<div class="mc-summary" aria-live="polite"></div><div class="mc-list"></div><p class="mc-note"></p>';
    document.body.append(dialog);
    const q=s=>dialog.querySelector(s), region=q('#mc-region'), py=q('#mc-py');
    let mode='volume', data=[], ready=false;
    function selectOptions(el,items,all){const prev=el.value;el.replaceChildren(new Option(all,''),...items.map(v=>new Option(v,v)));if(items.includes(prev))el.value=prev;}
    function refreshSizes(){const vals=[...new Set(data.filter(r=>!region.value||r.region===region.value).map(r=>String(r.py)))].sort((a,b)=>+a-+b);selectOptions(py,vals,'전체 평형');}
    function draw(){
      q('#mc-scope').textContent=(window.CAPTXT||'현재 가격대')+' · 아파트맵 수록 평형';
      q('.mc-tabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
      if(!ready){q('.mc-summary').textContent='자료 준비 중입니다. 지도 로딩 완료 후 다시 열어 주세요.';q('.mc-list').replaceChildren();return;}
      const m=modes[mode];
      const subset=data.filter(r=>(!region.value||r.region===region.value)&&(!py.value||String(r.py)===py.value));
      const list=ranked(data,mode,region.value,py.value);
      const latest=subset.map(r=>r.last).filter(Boolean).map(x=>String(x).replace(/\./g,'-')).sort().at(-1);
      q('.mc-summary').textContent=m.unit+' · 유효 '+list.length.toLocaleString()+' / 후보 '+subset.length.toLocaleString()+'개 평형'+(latest?' · 마지막 거래일 '+latest:'');
      q('.mc-note').textContent='국토부 실거래를 바탕으로 아파트맵에 수록된 현재 가격대 후보만 비교합니다. 거래량은 평형별로 집계하며, 세대수 대비는 전체 단지 세대수를 분모로 한 참고 지표입니다(통합·추정 세대수는 제외). 가격 순위는 최근 12개월 5건 이상 및 3개월 1건 이상인 평형의 추정 시세이며, 다른 평형을 섞으면 가격 비교가 제한됩니다. 미확인 자료는 제외하고 추천 산식에는 반영하지 않습니다.';
      const root=q('.mc-list');root.replaceChildren();
      if(!list.length){root.textContent='조건에 맞는 확인 가능한 데이터가 없습니다.';return;}
      const max=m.value(list[0])||1;let previous=null,rank=0;
      list.slice(0,100).forEach((r,i)=>{
        const v=m.value(r);if(v!==previous)rank=i+1;previous=v;
        const b=document.createElement('button');b.type='button';b.className='mc-row';b.dataset.i=String(r.i);
        b.innerHTML='<span class="mc-rank">'+rank+'</span><span class="mc-main"><strong>'+esc(r.name)+'</strong><small>'+esc(r.area)+' · '+r.py+'평 · '+price(r.p)+'</small><span class="mc-track"><span style="width:'+Math.max(0,Math.min(100,v/max*100)).toFixed(2)+'%"></span></span></span><span class="mc-value">'+esc(m.format(v))+'</span>';
        root.append(b);
      });
      if(list.length>100){const p=document.createElement('p');p.className='mc-note';p.textContent='상위 100개 평형 표시 · 지역과 평형을 선택해 범위를 좁힐 수 있습니다.';root.append(p);}
    }
    function open(){
      ready=Boolean(document.body.dataset.aptReadyMs);
      try{data=ready?rows(D):[];}catch(_){data=[];ready=false;}
      selectOptions(region,[...new Set(data.map(r=>r.region))].sort((a,b)=>a.localeCompare(b,'ko')),'전체 지역');refreshSizes();draw();
      if(!dialog.open)dialog.showModal();
    }
    window.APTMarket.open=open;
    q('.mc-close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
    q('.mc-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(b){mode=b.dataset.mode;draw();}});
    region.addEventListener('change',()=>{refreshSizes();draw();});py.addEventListener('change',draw);
    q('.mc-list').addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(!b)return;const i=Number(b.dataset.i);dialog.close();if(Number.isInteger(i)&&D[i])select(i,true);});
  }
  setup();
})();