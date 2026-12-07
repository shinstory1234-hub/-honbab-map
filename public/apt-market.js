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
    try{ const r=pkR(d); if(num(r)!=null&&r>0)peak=r*100; }catch{}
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
  let lastData, lastRows, lastVersion;
  function detail(d,ds){
    const r=row(d,-1);if(!r)return '';
    if(ds!==lastData||lastVersion!==window.__RCV){lastData=ds;lastVersion=window.__RCV;lastRows=rows(ds);}
    const peers=comparable(r,lastRows);
    const rank=eligiblePrice(r)?1+peers.filter(x=>x.p>r.p).length:null;
    const rankText=rank!=null?rank+' / '+peers.length+'위':'표본 부족';
    return '<section class="sec mc-detail"><h3>시장 성적표 <small>추천 순위 미반영</small></h3><div class="mc-kpis">'
      +'<div><span>지역 내 가격 순위</span><b>'+esc(rankText)+'</b><small>'+esc(r.region)+' · '+r.py+'평 · 현재 가격대</small></div>'
      +'<div><span>최근 3개월 거래</span><b>'+fmt(r.n3)+(r.n3==null?'':'건')+'</b><small>해당 평형 · 12개월 '+fmt(r.n)+'건</small></div>'
      +'<div><span>100세대당 거래</span><b>'+pct(r.rate)+'</b><small>단지 전체 세대수 대비 해당 평형 거래</small></div>'
      +'<div><span>전고점 회복률</span><b>'+pct(r.peak)+'</b><small>전고점과 같으면 100%</small></div>'
      +'</div><p class="note">가격 순위는 현재 가격대의 동일 표시 평형 중 최근 12개월 5건 이상, 3개월 1건 이상인 후보의 추정 시세 기준입니다. 시장 전체 순위가 아닙니다.</p></section>';
  }

  const DAY=86400000, LIMIT=24;
  const med=a=>{if(!a.length)return null;const s=[...a].sort((a,b)=>a-b),i=s.length>>1;return s.length%2?s[i]:(s[i-1]+s[i])/2;};
  const day=n=>{const s=String(n);return /^\d{8}$/.test(s)?Date.UTC(+s.slice(0,4),+s.slice(4,6)-1,+s.slice(6,8)):NaN;};
  const asof=()=>Math.floor((Date.now()+9*3600000)/DAY)*DAY-30*DAY;
  const date=n=>new Date(n).toISOString().slice(0,10);
  const ret=(a,b)=>a!=null&&b>0?(a/b-1)*100:null;
  const signed=x=>x==null?'—':(x>0?'+':'')+x.toFixed(1)+'%';
  const pp=x=>x==null?'—':(x>0?'+':'')+x.toFixed(1)+'%p';
  const cache=new Map(), aliases={'상계주공14|서울 노원구 상계동':'11350|상계동|상계주공14(고층)','상계주공10|서울 노원구 상계동':'11350|상계동|상계주공10(고층)','상계주공2|서울 노원구 상계동':'11350|상계동|상계주공2(고층)','주공8|광명시 하안동':'41210|하안동|주공8(고층)'};
  function tradeKey(d){if(window.aptLkey)return window.aptLkey(d);const k=d.n+'|'+d.area,t=(d.types||[]).find(t=>t.py===d.py),s=window.FARD?.[k]?.[6];return t?.tradeKey||d.liveKey||aliases[k]||(s?s+'|'+String(d.area).split(' ').pop()+'|'+d.n:null);}
  async function fetchTrades(k,signal){
    if(!k)return null;
    if(window.APT_DX_INFO?.[k])return window.APT_DX_INFO[k];
    if(cache.has(k))return cache.get(k);
    const r=await fetch('/api/apt-dx?v=5&k='+encodeURIComponent(k),{signal:AbortSignal.any([signal,AbortSignal.timeout(10000)])});
    if(!r.ok)throw Error('실거래 조회 실패');
    const j=await r.json();
    if(!Array.isArray(j?.t))throw Error('실거래 응답 오류');
    if(cache.size>=128)cache.delete(cache.keys().next().value);
    cache.set(k,j);return j;
  }
  function historyStats(r,j,end){
    const bs=[...new Set((j?.lc||[]).filter(t=>+t[1]===r.py).map(t=>+t[0]).filter(x=>x>0))];if(bs.length!==1)return null;const bucket=bs[0];
    const trades=(j.t||[]).filter(t=>Math.round(+t[1]/5)*5===bucket&&+t[2]>2&&+t[3]>0&&!t[4]&&!t[5]).map(t=>({d:day(t[0]),p:+t[3]})).filter(t=>Number.isFinite(t.d)&&t.d<=end).sort((a,b)=>a.d-b.d);if(!trades.length)return null;
    const win=e=>trades.filter(t=>t.d>e-90*DAY&&t.d<=e), mid=e=>{const t=win(e);return t.length>=3?med(t.map(x=>x.p)):null;};
    const current=win(end),prev=win(end-90*DAY),hist=trades.filter(t=>t.d<=end-90*DAY);
    let records=null,recordN=0;
    if(hist.length>=5&&hist[0].d<=end-455*DAY){let mx=hist.reduce((m,t)=>Math.max(m,t.p),0),n=0;for(let i=0;i<current.length;){let k=i,next=mx;while(k<current.length&&current[k].d===current[i].d){if(current[k].p>mx)n++;next=Math.max(next,current[k].p);k++;}mx=next;i=k;}records=n;recordN=current.length;}
    const p=mid(end);return {...r,bucket,n90:current.length,nPrev:prev.length,r90:ret(p,mid(end-90*DAY)),r365:ret(p,mid(end-365*DAY)),records,recordN,annual:[3,2,1,0].map(y=>mid(end-y*365*DAY))};
  }
  function sample(a,focus){a=[...a].sort((x,y)=>x.key.localeCompare(y.key,'ko'));if(a.length<=LIMIT)return a;const s=Array.from({length:LIMIT},(_,i)=>a[Math.floor((i+.5)*a.length/LIMIT)]);if(focus&&!s.some(r=>r.i===focus.i))s[s.length-1]=focus;return s;}
  function summarize(a){const counts=new Map();a.forEach(r=>counts.set(r.bucket,(counts.get(r.bucket)||0)+1));const b=[...counts].sort((x,y)=>y[1]-x[1]||x[0]-y[0])[0]?.[0],s=a.filter(r=>r.bucket===b),m90=s.filter(r=>r.r90!=null),m365=s.filter(r=>r.r365!=null),known=s.filter(r=>r.records!=null);const den=known.reduce((n,r)=>n+r.recordN,0),records=known.reduce((n,r)=>n+r.records,0),total=s.reduce((n,r)=>n+r.n90,0),prior=s.reduce((n,r)=>n+r.nPrev,0);return {s,m90:m90.length>=5?med(m90.map(r=>r.r90)):null,m365:m365.length>=5?med(m365.map(r=>r.r365)):null,n90:m90.length,n365:m365.length,total,prior,volume:prior>=5?ret(total,prior):null,records,den,recordRate:den>=10&&known.length>=3?records/den*100:null,recordCoverage:known.length};}
  function rankHistory(s,r){const f=s.filter(x=>x.annual.every(v=>v!=null));return f.length>=5&&f.some(x=>x.key===r.key)?{n:f.length,ranks:r.annual.map((p,i)=>1+f.filter(x=>x.annual[i]>p).length)}:null;}
  function aggregates(data){const m=new Map();data.forEach(r=>{if(!m.has(r.region))m.set(r.region,[]);m.get(r.region).push(r);});return [...m].map(([region,a])=>{const v=a.filter(eligiblePrice),known=a.filter(r=>r.n3!=null),peaks=a.filter(r=>r.peak!=null);return {region,n:a.length,nprice:v.length,price:v.length>=5?med(v.map(r=>r.p/r.py)):null,volume:known.length?known.reduce((n,r)=>n+r.n3,0):null,nvol:known.length,peak:peaks.length>=5?peaks.filter(r=>r.peak>=100).length/peaks.length*100:null};});}
  let overlays=[];
  function clearMap(){overlays.forEach(o=>o.setMap(null));overlays=[];document.getElementById('mc-map-clear')?.remove();}
  function showMap(list,base){clearMap();if(typeof map==='undefined'||!map||!window.kakao?.maps||base==null)return false;const bounds=new kakao.maps.LatLngBounds();for(const r of list){const d=D[r.i];if(r.r365==null||!d?._pos)continue;const v=r.r365-base,tag=document.createElement('button');tag.type='button';tag.textContent=pp(v);tag.title=r.name+' · 지역 표본 대비 1년 초과 상승률';tag.style.cssText='background:'+(v>=0?'#b42318':'#1558a6')+';color:#fff;padding:5px 8px;border:2px solid #fff;border-radius:12px;font:700 12px sans-serif;white-space:nowrap';tag.onclick=()=>select(r.i,true);const o=new kakao.maps.CustomOverlay({position:d._pos,content:tag,zIndex:12,yAnchor:1.65});o.setMap(map);overlays.push(o);bounds.extend(d._pos);}if(!overlays.length)return false;const b=document.createElement('button');b.id='mc-map-clear';b.textContent='시장지도 끄기 ×';b.style.cssText='position:absolute;z-index:8;left:12px;top:46px;background:var(--bg);color:var(--text);border:1px solid var(--border);padding:8px;border-radius:6px;font-size:12px;font-weight:700';b.onclick=clearMap;document.getElementById('map').parentNode.append(b);map.setBounds(bounds);return true;}
  function matrix(s,base){const a=s.filter(r=>r.r365!=null&&r.score!=null),m=med(a.map(r=>r.score));if(base==null||a.length<5)return '<p class="mc-note">매트릭스 비교군 부족</p>';const groups=[['추천점수 상위 · 상대 강세',r=>r.score>=m&&r.r365>=base],['추천점수 하위 · 상대 강세',r=>r.score<m&&r.r365>=base],['추천점수 상위 · 상대 약세',r=>r.score>=m&&r.r365<base],['추천점수 하위 · 상대 약세',r=>r.score<m&&r.r365<base]];return '<h3 class="mc-sub">추천점수 × 상대 상승률</h3><div class="mc-kpis">'+groups.map(([label,fn])=>{const g=a.filter(fn);return '<div><span>'+label+'</span><b>'+g.length+'곳</b>'+g.slice(0,4).map(r=>'<button class="mc-chip" data-i="'+r.i+'">'+esc(r.name)+'</button>').join('')+'</div>';}).join('')+'</div><p class="mc-note">표본의 점수·상승률 중위값으로 분류합니다. 기존 추천 순위 미반영.</p>';}
  function historyHTML(sum,requested,total,end){const {s,m90,m365,volume,recordRate,records,den}=sum,display=s.filter(r=>r.r365!=null).sort((a,b)=>b.r365-a.r365);return '<div class="mc-history"><p class="mc-note">기준일 '+date(end)+' · 신고 지연 고려 최근 30일 제외 · 동일 면적 '+s.length+' / 조회 '+requested+' / 후보 '+total+' · 전용 '+(s[0]?.bucket??'—')+'㎡(5㎡ 묶음)</p><div class="mc-kpis"><div><span>직전 90일 대비 중위 상승률</span><b>'+signed(m90)+'</b><small>'+sum.n90+'개 평형</small></div><div><span>1년 전 동기간 대비 중위 상승률</span><b>'+signed(m365)+'</b><small>'+sum.n365+'개 평형</small></div><div><span>90일 거래량 변화</span><b>'+signed(volume)+'</b><small>'+sum.prior+' → '+sum.total+'건</small></div><div><span>관측 이력 신고가율</span><b>'+pct(recordRate)+'</b><small>'+records+' / '+den+'건 · '+sum.recordCoverage+'개 평형</small></div></div><button class="mc-chip" id="mc-show-map" '+(m365==null?'disabled':'')+'>초과 상승률 지도 표시</button><h3 class="mc-sub">지역 표본 대비 초과 상승률</h3>'+(display.length?display.map(r=>{const rh=rankHistory(s,r),v=m365==null?null:r.r365-m365;return '<button class="mc-row" data-i="'+r.i+'"><span class="mc-main"><strong>'+esc(r.name)+'</strong><small>'+r.py+'평 · 1년 '+signed(r.r365)+' · 최근 '+r.n90+'건</small><small>'+(rh?'3년 전 → 현재: '+rh.ranks.map(x=>x+'위').join(' → ')+' / '+rh.n+'곳':'과거 순위 표본 부족')+'</small></span><span class="mc-value" style="color:'+(v==null?'inherit':v>=0?'#d14040':'#3573c5')+'">'+pp(v)+'</span></button>';}).join(''):'<p class="mc-note">비교 가능한 자료 부족</p>')+matrix(s,m365)+'<p class="mc-note">현재 가격대 후보의 표본 통계이며 전체 지역 지수가 아닙니다. 90일별 거래 3건 이상, 비교군 5곳 이상, 직거래·이상 표시·1~2층 제외. 신고가는 API 관측 이력 기준(1년 이상 이력, 5건 이상 선행 거래)입니다. 과거 순위는 모든 기준시점 자료가 있는 고정 비교군입니다.</p></div>';}

  window.APTMarket={detail};
  const style=document.createElement('style');style.textContent="\n/* 시장차트 독립 UI */\n.mc-launch{position:absolute;z-index:6;right:12px;top:190px;background:var(--bg);color:var(--primary-soft-fg);border:1px solid var(--border);border-radius:5px;padding:8px 12px;font-size:13px;font-weight:750}\n.mc-dialog{margin:auto;width:min(760px,calc(100% - 24px));max-height:calc(100dvh - 32px);padding:0;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:12px;overflow:auto;box-shadow:var(--shadow-float)}\n.mc-dialog::backdrop{background:rgba(10,12,16,.55)}\n.mc-header{display:flex;justify-content:space-between;gap:12px;padding:22px 24px 16px;border-bottom:1px solid var(--border-soft)}\n.mc-eyebrow{font-size:12px;color:var(--text-tertiary);font-weight:650}\n.mc-header h2{font-size:26px;letter-spacing:-.05em;margin:4px 0}\n.mc-header p,.mc-summary,.mc-note{font-size:12px;color:var(--text-tertiary);line-height:1.55}\n.mc-close{align-self:flex-start;white-space:nowrap;padding:8px;color:var(--text-secondary)}\n.mc-controls{padding:12px 24px;display:grid;gap:12px}\n.mc-tabs{display:flex;gap:6px;flex-wrap:wrap}\n.mc-tabs button{padding:8px 12px;border:1px solid var(--border);border-radius:5px;font-size:13px;font-weight:650;white-space:nowrap}\n.mc-tabs button[aria-pressed=true]{background:var(--primary-soft-bg);color:var(--primary-soft-fg);border-color:var(--primary)}\n.mc-filters{display:grid;grid-template-columns:1fr 1fr;gap:8px}\n.mc-filters label{display:grid;gap:4px;font-size:12px;color:var(--text-secondary)}\n.mc-filters select{min-width:0;max-width:100%;font:inherit;color:var(--text);background:var(--bg);border:1px solid var(--border);border-radius:5px;padding:9px}\n.mc-summary,.mc-note{padding:10px 24px}\n.mc-list{padding:0 24px;color:var(--text-secondary)}\n.mc-row{width:100%;display:grid;grid-template-columns:28px minmax(0,1fr) auto;align-items:center;gap:10px;text-align:left;padding:13px 0;border-top:1px solid var(--border-soft);font-variant-numeric:tabular-nums}\n.mc-rank{color:var(--text-tertiary);font-size:14px;font-weight:750}\n.mc-main{display:grid;gap:4px;min-width:0}.mc-main strong{font-size:14px;color:var(--text);overflow-wrap:anywhere}.mc-main small{font-size:11px;color:var(--text-tertiary)}\n.mc-track{display:block;height:4px;background:var(--bg-muted);border-radius:4px;overflow:hidden}.mc-track span{display:block;height:100%;background:var(--primary);border-radius:4px}\n.mc-value{font-weight:750;white-space:nowrap;color:var(--text);font-size:15px}\n.mc-kpis{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}\n.mc-kpis>div{padding:12px;background:var(--bg-subtle);border:1px solid var(--border-soft);border-radius:5px;display:grid;gap:5px;min-width:0}\n.mc-kpis span,.mc-kpis small{font-size:11px;line-height:1.4;color:var(--text-tertiary);overflow-wrap:anywhere}\n.mc-kpis b{font-size:18px;font-variant-numeric:tabular-nums}\n@media(max-width:767px){.mc-dialog{width:100%;max-height:calc(100dvh - 18px);margin:auto 0 0;border-radius:14px 14px 0 0}.mc-header,.mc-controls,.mc-summary,.mc-note,.mc-list{padding-left:16px;padding-right:16px}.mc-tabs button{padding:8px 9px}.mc-value{font-size:13px}.mc-kpis b{font-size:17px}}\n";document.head.append(style);style.textContent+=' .mc-history .mc-kpis{margin:10px 0}.mc-sub{font-size:15px;margin:18px 0 8px}.mc-chip{display:inline-block;max-width:100%;padding:8px 10px;margin:3px 2px;border:1px solid var(--border);border-radius:6px;color:var(--primary-soft-fg);font-size:12px;font-weight:700;overflow-wrap:anywhere}.mc-chip:disabled{opacity:.45}.mc-history .mc-row{grid-template-columns:minmax(0,1fr) auto}.mc-history .mc-note,.mc-list .mc-note{padding:10px 0}.mc-reg{padding:12px 0;border-top:1px solid var(--border-soft);display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:8px;align-items:center;font-size:13px}.mc-reg small{display:block;font-size:11px;color:var(--text-tertiary);margin-top:3px}';
  style.textContent+=".mc-field{display:grid;gap:5px;min-width:0;font-size:12px;font-weight:650;color:var(--text-secondary)}.mc-field select[hidden]{display:none!important}.mc-picker-trigger{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-width:0;min-height:42px;padding:10px 11px;border:1px solid var(--border);border-radius:7px;background:var(--bg);color:var(--text);font-size:14px;font-weight:700;text-align:left;cursor:pointer}.mc-picker-trigger span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.mc-picker-trigger:after{content:\"\";width:7px;height:7px;border-right:1.8px solid currentColor;border-bottom:1.8px solid currentColor;transform:translateY(-2px) rotate(45deg);opacity:.55;flex:none}.mc-picker-trigger[data-selected=true]{border-color:var(--primary);color:var(--primary-soft-fg);background:var(--primary-soft-bg)}.mc-pick{position:fixed;inset:0;margin:auto;width:min(440px,calc(100% - 32px));max-height:min(75dvh,620px);padding:0;border:1px solid var(--border);border-radius:14px;background:var(--bg);color:var(--text);box-shadow:var(--shadow-float);overflow:hidden;font-family:inherit}.mc-pick[open]{display:flex;flex-direction:column}.mc-pick::backdrop{background:rgba(12,15,20,.38)}.mc-pick-head{display:flex;align-items:center;justify-content:space-between;padding:18px 20px 12px;border-bottom:1px solid var(--border-soft)}.mc-pick-head h3{font-size:18px;letter-spacing:-.035em;margin:0;font-weight:760}.mc-pick-close{font-size:13px;padding:8px;color:var(--text-secondary);background:transparent;border:0;cursor:pointer}.mc-pick-search{margin:12px 16px 4px;min-height:40px;padding:9px 12px;border:1px solid var(--border);border-radius:7px;background:var(--bg-subtle);color:var(--text);font:inherit;font-size:14px}.mc-pick-list{overflow:auto;overscroll-behavior:contain;padding:6px 16px 16px;min-height:0}.mc-pick-option{display:flex;justify-content:space-between;align-items:center;gap:8px;text-align:left;width:100%;min-height:45px;padding:10px 12px;border:0;border-bottom:1px solid var(--border-soft);background:var(--bg);color:var(--text);font-size:14px;font-weight:600;cursor:pointer}.mc-pick-option[aria-pressed=true]{background:var(--primary-soft-bg);color:var(--primary-soft-fg);border-radius:7px;border-color:transparent;font-weight:750}.mc-pick-option[aria-pressed=true]:after{content:\"✓\";flex:none}.mc-pick-list.is-size{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;align-content:start;padding-top:14px}.mc-pick-list.is-size .mc-pick-option{justify-content:center;text-align:center;border:1px solid var(--border);border-radius:7px;min-height:42px;padding:7px 4px}.mc-pick-list.is-size .mc-pick-option:first-child{grid-column:1/-1}.mc-pick-list.is-size .mc-pick-option[aria-pressed=true]{border-color:var(--primary)}.mc-pick-list.is-size .mc-pick-option[aria-pressed=true]:after{content:none}.mc-pick-empty{padding:20px 8px;text-align:center;font-size:13px;color:var(--text-tertiary)}.mc-picker-trigger:focus-visible,.mc-pick-option:focus-visible,.mc-pick-close:focus-visible{outline:2px solid var(--primary);outline-offset:-2px}@media(max-width:767px){.mc-pick{inset:auto 0 0;margin:0 auto;width:100%;max-height:72dvh;border-radius:16px 16px 0 0;padding-bottom:env(safe-area-inset-bottom);border-bottom:0}}";
  style.textContent+=".mc-dialog{box-sizing:border-box;position:fixed;inset:0;margin:auto;max-width:calc(100% - 24px);width:min(760px,calc(100% - 24px));max-height:calc(100dvh - 32px)}.mc-dialog.mc-picking{overflow:hidden;width:min(480px,calc(100% - 24px));max-width:calc(100% - 24px);height:auto;max-height:72dvh}.mc-dialog.mc-picking> :not(.mc-pick){display:none!important}.mc-pick{position:static;inset:auto;margin:0;width:100%;max-width:none;max-height:72dvh;padding:0;border:0;border-radius:0;box-shadow:none;background:var(--bg);color:var(--text);overflow:hidden;display:flex;flex-direction:column}.mc-pick[hidden],.mc-pick-search[hidden]{display:none!important}.mc-pick-head{padding:15px 20px 10px;border:0;flex:none}.mc-pick-head h3{font-size:18px;letter-spacing:-.03em;font-weight:800}.mc-pick-close{font-size:13px;padding:8px 4px}.mc-pick-search{margin:0 20px 8px;flex:none}.mc-pick-list{display:block!important;padding:0 0 12px;overflow:auto;min-height:0;overscroll-behavior:contain}.mc-pick-option,.mc-pick-list.is-size .mc-pick-option{display:flex;justify-content:space-between;text-align:left;width:100%;min-height:44px;padding:10px 20px;border:0;border-radius:0;background:var(--bg);color:var(--text);font-size:15px;font-weight:500}.mc-pick-option[aria-pressed=true],.mc-pick-list.is-size .mc-pick-option[aria-pressed=true]{background:var(--bg);border:0;border-radius:0;color:var(--primary-soft-fg);font-weight:750}.mc-pick-option[aria-pressed=true]:after,.mc-pick-list.is-size .mc-pick-option[aria-pressed=true]:after{content:\"✓\";flex:none}.mc-pick-option:hover,.mc-pick-option:active{background:var(--bg-subtle)}@media(max-width:767px){.mc-dialog,.mc-dialog.mc-picking{inset:auto 0 0;margin:0 auto;width:100%;max-width:100%;border-radius:14px 14px 0 0;border-bottom:0}.mc-dialog.mc-picking{max-height:68dvh}.mc-pick{max-height:68dvh;padding-bottom:env(safe-area-inset-bottom)}}";
  const modes={region:{label:'지역 비교'},history:{label:'상승률·신고가'},volume:{label:'거래량',unit:'최근 3개월 거래',value:r=>r.n3,format:x=>fmt(x)+'건'},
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
      +'<div class="mc-filters"><div class="mc-field"><span>지역</span><select id="mc-region" hidden></select><button type="button" class="mc-picker-trigger" id="mc-region-trigger" aria-haspopup="dialog" aria-label="지역 선택"></button></div><div class="mc-field"><span>표시 평형</span><select id="mc-py" hidden></select><button type="button" class="mc-picker-trigger" id="mc-py-trigger" aria-haspopup="dialog" aria-label="표시 평형 선택"></button></div></div></div>'
      +'<div class="mc-summary" aria-live="polite"></div><div class="mc-list"></div><p class="mc-note"></p>';
    document.body.append(dialog);
    const q=s=>dialog.querySelector(s), region=q('#mc-region'), py=q('#mc-py');
    const picker=document.createElement('section');picker.className='mc-pick';picker.hidden=true;picker.setAttribute('aria-labelledby','mc-pick-title');
    picker.innerHTML='<div class="mc-pick-head"><h3 id="mc-pick-title"></h3><button type="button" class="mc-pick-close" aria-label="시장차트로 돌아가기">뒤로</button></div><input class="mc-pick-search" type="search" placeholder="지역명 검색" aria-label="지역명 검색" autocomplete="off"><div class="mc-pick-list"></div>';
    dialog.append(picker);
    const regionTrigger=q('#mc-region-trigger'),pyTrigger=q('#mc-py-trigger'),pickList=picker.querySelector('.mc-pick-list'),pickSearch=picker.querySelector('.mc-pick-search'),pickClose=picker.querySelector('.mc-pick-close');
    let pickSelect=null,pickTrigger=null;
    const optionText=(o,s)=>s===py&&o.value?o.textContent+'평':o.textContent;
    function syncPickers(){for(const [s,b] of [[region,regionTrigger],[py,pyTrigger]]){const o=s.selectedOptions[0];const v=document.createElement('span');v.textContent=o?optionText(o,s):'선택';b.replaceChildren(v);b.dataset.selected=String(Boolean(s.value));b.setAttribute('aria-label',(s===region?'지역':'표시 평형')+': '+v.textContent);}}
    function drawPicker(){if(!pickSelect)return;const term=pickSearch.value.trim().replace(/\s/g,'');pickList.replaceChildren();for(const o of pickSelect.options){if(o.disabled||term&&!o.textContent.replace(/\s/g,'').includes(term))continue;const b=document.createElement('button');b.type='button';b.className='mc-pick-option';b.textContent=optionText(o,pickSelect);b.setAttribute('aria-pressed',String(o.selected));b.onclick=()=>{const s=pickSelect,changed=s.value!==o.value;s.value=o.value;closePicker();if(changed)s.dispatchEvent(new Event('change',{bubbles:true}));else syncPickers();};pickList.append(b);}if(!pickList.children.length){const p=document.createElement('p');p.className='mc-pick-empty';p.textContent='검색 결과가 없습니다.';pickList.append(p);}}
    function openPicker(s,b){if(!picker.hidden)return;pickSelect=s;pickTrigger=b;picker.querySelector('h3').textContent=s===region?'지역 선택':'표시 평형 선택';pickSearch.hidden=s===py;pickSearch.value='';drawPicker();picker.hidden=false;dialog.classList.add('mc-picking');dialog.setAttribute('aria-labelledby','mc-pick-title');dialog.scrollTop=0;pickClose.focus({preventScroll:true});const selected=pickList.querySelector('[aria-pressed=true]');if(selected)selected.scrollIntoView({block:'nearest'});}
    function closePicker(restore=true){if(picker.hidden)return;picker.hidden=true;dialog.classList.remove('mc-picking');dialog.setAttribute('aria-labelledby','mc-title');const trigger=pickTrigger;pickSelect=null;pickTrigger=null;if(restore)trigger?.focus({preventScroll:true});}
    regionTrigger.onclick=()=>openPicker(region,regionTrigger);pyTrigger.onclick=()=>openPicker(py,pyTrigger);pickSearch.addEventListener('input',drawPicker);pickClose.onclick=()=>closePicker();dialog.addEventListener('cancel',e=>{if(!picker.hidden){e.preventDefault();closePicker();}});

    let mode='volume', data=[], ready=false, runId=0, focus=null, controller; const results=new Map();
    function stop(){runId++;controller?.abort();controller=null;}
    function selectOptions(el,items,all){const prev=el.value;el.replaceChildren(new Option(all,''),...items.map(v=>new Option(v,v)));if(items.includes(prev))el.value=prev;}
    function refreshSizes(){const vals=[...new Set(data.filter(r=>!region.value||r.region===region.value).map(r=>String(r.py)))].sort((a,b)=>+a-+b);selectOptions(py,vals,'전체 평형');}
    function draw(){
      syncPickers();
      q('#mc-scope').textContent=(window.CAPTXT||'현재 가격대')+' · 아파트맵 수록 평형';
      q('.mc-tabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
      if(!ready){q('.mc-summary').textContent='자료 준비 중입니다. 지도 로딩 완료 후 다시 열어 주세요.';q('.mc-list').replaceChildren();return;}
      const root=q('.mc-list');root.replaceChildren();
      const now=data.filter(r=>(!region.value||r.region===region.value)&&(!py.value||String(r.py)===py.value));
      if(mode==='region'){
        const groups=aggregates(now).sort((a,b)=>(b.price??-1)-(a.price??-1));q('.mc-summary').textContent='지역별 시세·거래·회복 현황 · '+groups.length+'개 지역';q('.mc-note').textContent='현재 가격대 후보만 비교합니다. 평당가는 표시 평수 기준 추정 시세의 중위값이며 유효 평형 5개 이상에서 표시. 전고점 회복 비율은 확인 평형 5개 이상에서 표시.';
        root.innerHTML='<div class="mc-reg"><b>지역</b><b>표시 평당가</b><b>3개월 거래</b></div>'+groups.map(g=>'<button type="button" class="mc-reg" data-region="'+esc(g.region)+'" style="width:100%;text-align:left"><span><strong>'+esc(g.region)+'</strong><small>'+g.n+'개 평형 · 회복 '+pct(g.peak)+'</small></span><span>'+(g.price==null?'—':Math.round(g.price).toLocaleString()+'만')+'<small>가격 표본 '+g.nprice+'개</small></span><span>'+fmt(g.volume)+'건<small>거래 표본 '+g.nvol+'개</small></span></button>').join('');return;
      }
      if(mode==='history'){
        q('.mc-summary').textContent='지역·동일 평형 실거래 분석';q('.mc-note').textContent='최대 24개 평형의 단지명 기준 균등 표본을 요청 시 조회합니다.';
        if(!region.value||!py.value){root.innerHTML='<p class="mc-note">지역과 평형을 모두 선택해 주세요.</p>';return;}
        const k=region.value+'|'+py.value+'|'+(focus?.i??'')+'|'+date(asof()),c=results.get(k);
        if(c){root.innerHTML=historyHTML(c.sum,c.requested,c.total,c.end);root.querySelector('#mc-show-map')?.addEventListener('click',()=>{if(showMap(c.sum.s,c.sum.m365))dialog.close();else alert('지도 표시 가능한 표본이 없습니다.');});return;}
        const button=document.createElement('button');button.className='mc-chip';button.textContent='실거래 분석 시작';root.append(button);
        button.onclick=async()=>{
          stop();const token=runId;controller=new AbortController();
          const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(18000)]);
          const candidates=sample(now,now.find(r=>r.i===focus?.i)),end=asof(),out=[];
          let completed=0,failed=0,next=0;button.disabled=true;
          const worker=async()=>{
            while(!signal.aborted&&next<candidates.length){
              const r=candidates[next++];
              try {const value=await fetchTrades(tradeKey(D[r.i]),signal),history=value&&historyStats(r,value,end);if(history)out.push(history);}
              catch {failed++;}
              finally {completed++;if(token===runId&&button.isConnected)button.textContent='거래 확인 '+completed+' / '+candidates.length;}
            }
          };
          await Promise.all(Array.from({length:4},worker));
          if(token!==runId)return;
          const missing=failed+candidates.length-completed;
          if(missing){
            const status=document.createElement('p');status.setAttribute('role','status');status.className='mc-note';
            status.textContent=missing+'개 평형의 실거래 조회 실패 · 다시 시도해 주세요.';
            root.querySelector('[role=status]')?.remove();root.prepend(status);
            button.textContent='실거래 분석 다시 시도';button.disabled=false;
            root.querySelector('.mc-history')?.remove();
            if(out.length)button.insertAdjacentHTML('afterend',historyHTML(summarize(out),candidates.length,now.length,end));
            root.querySelector('#mc-show-map')?.remove();
            return;
          }
          if(results.size>=32)results.delete(results.keys().next().value);
          results.set(k,{sum:summarize(out),requested:candidates.length,total:now.length,end});draw();
        };return;
      }
      if(mode==='price'&&!py.value){
        q('.mc-summary').textContent='가격을 비교할 표시 평형을 선택해 주세요.';
        q('.mc-note').textContent='같은 표시 평형의 아파트를 비교합니다.';
        return;
      }
      const m=modes[mode];
      const subset=data.filter(r=>(!region.value||r.region===region.value)&&(!py.value||String(r.py)===py.value));
      const list=ranked(data,mode,region.value,py.value);
      const latest=subset.map(r=>r.last).filter(Boolean).map(x=>String(x).replace(/\./g,'-')).sort().at(-1);
      q('.mc-summary').textContent=m.unit+' · 유효 '+list.length.toLocaleString()+' / 후보 '+subset.length.toLocaleString()+'개 평형'+(latest?' · 마지막 거래일 '+latest:'');
      q('.mc-note').textContent='국토부 실거래를 바탕으로 아파트맵에 수록된 현재 가격대 후보만 비교합니다. 거래량은 평형별로 집계하며, 세대수 대비는 전체 단지 세대수를 분모로 한 참고 지표입니다(통합·추정 세대수는 제외). 가격 순위는 최근 12개월 5건 이상 및 3개월 1건 이상인 평형의 추정 시세이며, 다른 평형을 섞으면 가격 비교가 제한됩니다. 미확인 자료는 제외하고 추천 산식에는 반영하지 않습니다.';
      root.replaceChildren();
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
    function open(d){
      closePicker(false);clearMap();stop();focus=null;
      ready=Boolean(document.body.dataset.aptReadyMs);
      try{data=ready?rows(D):[];}catch{data=[];ready=false;}
      selectOptions(region,[...new Set(data.map(r=>r.region))].sort((a,b)=>a.localeCompare(b,'ko')),'전체 지역');if(d){focus=data.find(r=>r.i===D.indexOf(d));if(focus){region.value=focus.region;mode='history';}}refreshSizes();if(focus)py.value=String(focus.py);draw();
      if(!dialog.open)dialog.showModal();
    }
    window.APTMarket.open=open;
    q('.mc-close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',()=>{closePicker(false);stop();});
    dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){if(!picker.hidden)closePicker();else dialog.close();}}});
    q('.mc-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(b){stop();mode=b.dataset.mode;draw();}});
    region.addEventListener('change',()=>{stop();focus=null;refreshSizes();draw();});py.addEventListener('change',()=>{stop();focus=null;draw();});
    q('.mc-list').addEventListener('click',e=>{const rb=e.target.closest('button[data-region]');if(rb){stop();focus=null;region.value=rb.dataset.region;refreshSizes();mode='history';draw();return;}const b=e.target.closest('button[data-i]');if(!b)return;const i=Number(b.dataset.i);dialog.close();if(Number.isInteger(i)&&D[i])select(i,true);});
  }
  setup();
})();