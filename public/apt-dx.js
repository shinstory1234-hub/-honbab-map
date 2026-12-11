/* 아파트맵 단지 상세 — 리치고 차용 기능(2026.11.16)
   첫 화면 번들에 안 들어감: 단지를 처음 눌렀을 때만 이 파일을 받고, 단지마다 /api/apt-dx 로 실거래를 받아 그림.
   - 실거래 차트(3년·5년·전체, 최근 3개월 중위 추세·거래량·최고가 표시), 최근 실거래 목록(신고가 N·직거래 표시)
   - 최근 실거래·최고가 대비·1년 전 대비 요약, 층별 가격(최근 12개월), 동 평당 순위
   - 같은 동 전체 단지 평당 시세 순위(가격대 무관)
   - 하락 레이스: 정렬 '최고가 대비 하락순'(직전 2년 최고가 → 최근 3개월 중위, 직거래·1~2층 제외) */
(function(){
  var ALIAS={
    '상계주공14|서울 노원구 상계동':'11350|상계동|상계주공14(고층)',
    '상계주공10|서울 노원구 상계동':'11350|상계동|상계주공10(고층)',
    '상계주공2|서울 노원구 상계동':'11350|상계동|상계주공2(고층)',
    '주공8|광명시 하안동':'41210|하안동|주공8(고층)'
  };
  function lkey(d){
    var k=d.n+'|'+d.area;
    var type=(d.types||[]).find(function(t){return t.py===d.py;});
    if(type?.tradeKey)return type.tradeKey;
    if(d.liveKey)return d.liveKey;
    if(ALIAS[k]) return ALIAS[k];
    var f=(window.FARD||{})[k], s=f&&f[6];
    return s?s+'|'+String(d.area).split(' ').pop()+'|'+d.n:null;
  }
  window.aptLkey=lkey;
  (function(){ var st=document.createElement('style'); st.textContent=
    '.dxbox,.dxbox *{box-sizing:border-box}.dxbox{max-width:100%}.dxbox svg{max-width:100%;height:auto;display:block;touch-action:pan-y}'
   +'.dxl{border-top:1px solid var(--border-soft)}'
   +'.dxr{display:flex;align-items:center;gap:12px;padding:11px 2px;border-bottom:1px solid var(--border-soft);min-width:0}'
   +'.dxr .l{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}'
   +'.dx-head{display:flex;align-items:center;gap:6px;min-width:0}'
   +'.dx-head b{min-width:0;font-size:14.5px;font-weight:650;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
   +'.dxr .l span{font-size:12.5px;color:var(--text-tertiary);white-space:normal;line-height:1.45}'
   +'.dxr .r{flex:none;text-align:right;font-size:15.5px;font-weight:750;color:var(--text);display:flex;flex-direction:column;align-items:flex-end;gap:2px}'
   +'.dxr .r small{font-size:11.5px;font-weight:500;color:var(--text-faint)}'
   +'.dxr .r.dim{color:var(--text-tertiary);font-weight:600}'
   +'.dxr .nw,.dxr .dg,.dxr .tag{flex:none;white-space:nowrap;font-style:normal;font-size:11px;font-weight:700;border-radius:4px;padding:2px 6px}'
   +'.dxr .nw{color:var(--badge-up-fg);background:var(--badge-up-bg)}'
   +'.dxr .tag{color:var(--primary-soft-fg);background:var(--primary-soft-bg)}'
   +'.dxr .dg{color:var(--text-secondary);background:var(--bg-muted)}'
   +'.dxr .no{flex:none;width:24px;font-style:normal;font-size:13px;font-weight:700;color:var(--text-faint);text-align:center}'
   +'.dxr.me{background:var(--primary-soft-bg);border:1px solid color-mix(in srgb,var(--primary) 28%,#0000);border-radius:8px;padding:11px 10px;margin:2px 0}.dxr.me .no{color:var(--primary-soft-fg)}'
   +'.dx-sep{text-align:center;padding:6px 0;font-size:14px;letter-spacing:.28em;color:var(--text-faint);border-bottom:1px solid var(--border-soft)}'
   +'.dxh{margin:22px 0 8px;font-size:15px;font-weight:700}.dxh small{margin-left:6px;font-size:12px;font-weight:500;color:var(--text-tertiary)}'
   +'.dxk{margin:2px 0 10px;font-size:14px}'
   +'.dxrow-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0 4px}'
   +'.dxrow-cnt{font-size:11.5px;font-weight:700;color:var(--primary-soft-fg);background:var(--primary-soft-bg);padding:3px 8px;border-radius:999px;white-space:nowrap}'
   +'.dxrow{display:flex;align-items:stretch;gap:6px;overflow-x:auto;margin:4px 0 12px;padding:2px 0;scrollbar-width:none;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch}'
   +'.dxrow::-webkit-scrollbar{display:none}'
   +'.dxrow:not(.is-end){-webkit-mask-image:linear-gradient(90deg,#000 86%,#0000);mask-image:linear-gradient(90deg,#000 86%,#0000)}'
   +'.dxc1{flex:0 0 auto;min-width:84px;min-height:48px;padding:7px 10px;border:1px solid var(--border);border-radius:8px;background:var(--bg-subtle);color:var(--text-secondary);font-size:13.5px;font-weight:700;line-height:1.25;text-align:center;white-space:nowrap}'
   +'.dxc1 small{display:block;font-size:11px;font-weight:500;line-height:1.35;margin-top:2px;color:var(--text-tertiary)}'
   +'.dxc1.on{background:var(--primary-soft-bg);border:2px solid var(--primary);color:var(--primary-soft-fg);padding:6px 9px;font-weight:800}'
   +'.dxc1.on small{color:var(--primary-soft-fg)}'
   +'.dxhero{background:transparent;border:0;padding:8px 0 14px;margin:0 0 10px;border-bottom:1px solid var(--border-soft)}'
   +'.dxhero .lbl{font-size:12.5px;color:var(--text-tertiary)}.dxhero .big{font-size:30px;font-weight:800;letter-spacing:-.04em;margin:4px 0 8px;color:var(--text)}'
   +'.dxhero .pills{display:flex;flex-wrap:wrap;gap:6px 14px;margin-bottom:8px}.dxhero .mini{font-size:12.5px;color:var(--text-tertiary)}.dxhero .mini b{color:var(--text)}'
   +'.dxpill{font-size:12.5px;color:var(--text-secondary)}.dxpill.up b{color:var(--up)}.dxpill.dn b{color:var(--primary-soft-fg)}'
   +'.dxseg{display:flex;border-bottom:1px solid var(--border-soft);margin:0 0 10px}.dxseg button{flex:1;min-height:44px;border:0;border-bottom:2px solid #0000;background:none;padding:8px 0;font-size:13px;font-weight:650;color:var(--text-tertiary)}'
   +'.dxseg button.on{color:var(--text);border-bottom-color:var(--text)}'
   +'.dx-tip{font-size:12px;color:var(--text-secondary);min-height:20px;margin:0 0 4px}'
   +'.dxtiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.dxtile{border:1px solid var(--border-soft);background:var(--bg);border-radius:8px;padding:10px 8px;min-height:44px;text-align:left;display:flex;flex-direction:column;gap:2px;min-width:0}'
   +'.dxtile span{font-size:12px;font-weight:650;color:var(--text-secondary)}.dxtile span small{font-weight:500;color:var(--text-faint);font-size:11px}.dxtile b{font-size:14.5px;font-weight:750;color:var(--text);white-space:normal;overflow-wrap:anywhere;line-height:1.25}.dxtile>small{font-size:11px;color:var(--text-faint)}'
   +'.dxtile.on{border-color:var(--primary);background:var(--primary-soft-bg);box-shadow:inset 0 0 0 1px var(--primary)}'
   +'.dxhrow{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.dxtg{min-height:44px;font-size:12.5px;font-weight:500;color:var(--text-tertiary);display:inline-flex;gap:6px;align-items:center;cursor:pointer}'
   +'.dxmore{width:100%;min-height:44px;margin-top:8px;padding:10px 12px;border:1px solid var(--border);background:var(--bg);border-radius:8px;font-size:13.5px;font-weight:650;color:var(--text)}'
   +'.dxlegend{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;font-size:11.5px;color:var(--text-tertiary);margin:6px 0 8px}'
   +'.dxlegend span{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}'
   +'.dxlegend i{width:8px;height:8px;border-radius:50%;background:var(--chart-dot)}'
   +'.dxlegend .line{width:14px;height:2px;background:var(--chart-line)}'
   +'.dxlegend .bar{width:8px;height:9px;border-radius:0;background:var(--chart-bar)}'
   +'.dxlegend .dxsource{flex-basis:100%;font-size:11px;color:var(--text-faint)}'
   +'.dxgap-note{margin:4px 0 12px;font-size:11.5px;line-height:1.5;color:var(--text-tertiary)}';
    document.head.appendChild(st); })();
  var CACHE={};
  function E(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function won(v){ if(v==null||!isFinite(v)) return '—'; v=Math.round(v); var e=Math.floor(v/10000), m=v%10000; return (e?e+'억'+(m?' ':''):'')+(m?m.toLocaleString()+(e?'':'만'):''); }
  function eo(v){ return (v/10000).toFixed(v>=100000?1:2).replace(/\.?0+$/,'')+'억'; }
  function ymd(n){ var s=String(n); return s.slice(2,4)+'.'+s.slice(4,6)+'.'+s.slice(6,8); }
  function tms(n){ var s=String(n); return Date.UTC(+s.slice(0,4),+s.slice(4,6)-1,+s.slice(6,8)); }
  function med(a){ if(!a.length) return null; a=a.slice().sort(function(x,y){return x-y;}); var h=a.length>>1; return a.length%2?a[h]:(a[h-1]+a[h])/2; }
  function pct(x){ return (x>=0?'+':'')+(x*100).toFixed(1)+'%'; }
  var ab=function(area){ return Math.round(area/5)*5; };
  // 시세 원천 bt_livecur의 기존 면적대 환산식과 동일. 실제 공급면적이 확인되지 않았으므로 반드시 '약' 표시.
  function areaChipLabel(bucket,lcPy,tradeKind){
    var py=Number(lcPy[bucket]);
    if(Number.isFinite(py)&&py>0)return py+'평';
    if(tradeKind||!Number.isFinite(bucket)||bucket<=0)return '평수 미확인';
    return '약 '+Math.round(bucket/2.512)+'평';
  }

  window.aptDxAreaText=function(rows,bucket){
    var vals=[];
    rows.forEach(function(t){if(ab(t[1])===bucket&&Number.isFinite(+t[1]))vals.push(+t[1]);});
    if(!vals.length)return bucket+'㎡';
    vals.sort(function(a,b){return a-b;});
    return Math.round(vals[vals.length>>1])+'㎡';
  };

  function listedAb(d,j){
    var row=(j.lc||[]).find(function(x){return x[1]===d.py;});
    return row?row[0]:null;
  }
  function pickAb(d,j){
    var lc=j.lc||[], exact=listedAb(d,j), r=null;
    // 추천의 17평은 같은 단지 전용 39.8㎡의 공급면적 표시명이다.
    if(exact==null&&d.py===17&&d.n==='수원센트럴아이파크자이'&&d.area==='수원 팔달구 인계동'){
      var rentalFlat=lc.find(function(t){return t[0]===40&&t[1]===16;});
      if(rentalFlat)return rentalFlat[0];
    }
    if(exact!=null)return exact;
    if(!r&&lc.length) r=lc.slice().sort(function(a,b){return Math.abs(a[1]-d.py)-Math.abs(b[1]-d.py);})[0];
    if(r) return r[0];
    var c={}; (j.t||[]).forEach(function(t){ var b=ab(t[1]); c[b]=(c[b]||0)+1; });
    var best=null; for(var b in c) if(best==null||c[b]>c[best]) best=b; return best!=null?+best:null;
  }

  // 직거래 표시가 없는 옛 거래(2026.8 이전) 중 같은 면적대 ±6개월 중위의 80% 미만 = 특수관계·이상 거래 의심(t[5]=1)
  function markOdd(all){
    if(all._odd)return;
    all._odd=1;
    const groups=new Map(), windowMs=183*864e5;
    for(const trade of all){
      if(trade[4])continue;
      const date=tms(trade[0]);
      if(!Number.isFinite(date))continue;
      const area=ab(trade[1]);
      if(!groups.has(area))groups.set(area,[]);
      groups.get(area).push({trade,date});
    }
    for(const group of groups.values()){
      group.sort((a,b)=>a.date-b.date);
      let from=0,to=0;
      for(const {trade,date} of group){
        while(group[from].date<date-windowMs)from++;
        while(to<group.length&&group[to].date<=date+windowMs)to++;
        if(to-from<4)continue;
        const prices=[];
        for(let i=from;i<to;i++){
          const peer=group[i].trade;
          if(peer!==trade)prices.push(peer[3]);
        }
        if(prices.length>=3&&trade[3]<med(prices)*.8)trade[5]=1;
      }
    }
  }
  function bad(t){ return t[4]||t[5]; }
  var TREND_WINDOW=90*864e5, MIN_MEDIAN_TRADES=5, INITIAL_TRADES=3;
  function koreaToday(){return Math.floor((Date.now()+9*3600000)/864e5)*864e5;}
  function chartData(rows,period){
    var now=koreaToday(), from=period==='all'?0:now-period*365.25*864e5;
    var history=[], months={}, monthDays={}, R=[];
    rows.forEach(function(t){
      if(bad(t)) return;
      var ms=tms(t[0]);
      if(ms<from-TREND_WINDOW||ms>now) return;
      var deal=[ms,t[3],t[0],t[2]];
      history.push(deal);
      if(ms<from) return;
      R.push(deal);
      var key=String(t[0]).slice(0,6);
      months[key]=(months[key]||0)+1;
      (monthDays[key]||=new Set()).add(ms);
    });
    if(!R.length) return {html:'<p class="note">이 기간에 표시할 실거래가 없어요.</p>',pts:[],W:360};
    var W=360,H=188,PL=44,PR=12,PT=18,PB=42,VH=22;
    var x0=period==='all'?Math.min(R[0][0],now-864e5):from, x1=now;
    var lo=Infinity,hi=-Infinity; R.forEach(function(deal){ lo=Math.min(lo,deal[1]); hi=Math.max(hi,deal[1]); });
    var keys=Object.keys(months).sort(), trend=[], start=0, end=0, previousMonth=null, previousTrendMonth=null, hasGap=false;
    keys.forEach(function(k){
      var year=+k.slice(0,4), monthIndex=+k.slice(4,6)-1, month=year*12+monthIndex;
      if(previousMonth!==null&&month-previousMonth>1) hasGap=true;
      previousMonth=month;
      var nextMonth=Date.UTC(year,monthIndex+1,1), date=nextMonth>now?now:nextMonth-864e5;
      while(end<history.length&&history[end][0]<=date) end++;
      while(start<end&&history[start][0]<date-TREND_WINDOW) start++;
      if(end-start<MIN_MEDIAN_TRADES||monthDays[k].size<2) return;
      var value=med(history.slice(start,end).map(function(deal){return deal[1];}));
      trend.push([date,value,previousTrendMonth===month-1]);
      lo=Math.min(lo,value); hi=Math.max(hi,value);
      previousTrendMonth=month;
    });
    var pad=(hi-lo)*.08||hi*.05; lo-=pad; hi+=pad;
    var X=function(ms){return PL+(ms-x0)/(x1-x0)*(W-PL-PR);}, Y=function(v){return PT+(hi-v)/(hi-lo)*(H-PT-PB);};
    var dots='', line='', pts=[];
    R.forEach(function(deal){
      var cx=X(deal[0]), cy=Y(deal[1]);
      pts.push({x:cx,y:cy,d:deal[2],p:deal[1],f:deal[3]});
      dots+='<circle cx="'+cx.toFixed(1)+'" cy="'+cy.toFixed(1)+'" r="2.3" fill="var(--chart-dot)" fill-opacity=".8"/>';
    });
    trend.forEach(function(point){
      line+=(point[2]?'L':'M')+X(point[0]).toFixed(1)+' '+Y(point[1]).toFixed(1); });
    var showMedianLine=line.includes('L');
    var vmax=Math.max.apply(null,keys.map(function(k){return months[k];}));
    var bw=Math.max(1.6,(W-PL-PR)/Math.max(12,(x1-x0)/(30.4*864e5))-1), bars='';
    keys.forEach(function(k){ var ms=Math.min(Date.UTC(+k.slice(0,4),+k.slice(4,6)-1,15),now), h=months[k]/vmax*VH; bars+='<rect x="'+(X(ms)-bw/2).toFixed(1)+'" y="'+(H-PB+16+VH-h-14).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+h.toFixed(1)+'" fill="var(--chart-bar)"/>'; });
    var top=R.reduce(function(a,deal){return deal[1]>a[1]?deal:a;},R[0]);
    var yrs='', y0=new Date(x0).getUTCFullYear(), y1=new Date(x1).getUTCFullYear(), step=Math.max(1,Math.ceil((y1-y0)/5));
    for(var y=y0+1;y<=y1;y+=step){ var xm=X(Date.UTC(y,0,1)); if(xm<PL+14||xm>W-PR-14) continue; yrs+='<text x="'+xm.toFixed(1)+'" y="'+(H-4)+'" font-size="11" text-anchor="middle" fill="var(--chart-axis)">'+y+'</text><line x1="'+xm.toFixed(1)+'" x2="'+xm.toFixed(1)+'" y1="'+PT+'" y2="'+(H-PB)+'" stroke="var(--chart-grid)"/>'; }
    var grid='';
    [0,.5,1].forEach(function(f){ var v=hi-(hi-lo)*f, yy=PT+f*(H-PT-PB); grid+='<text x="2" y="'+(yy+4).toFixed(1)+'" font-size="11" fill="var(--chart-axis)">'+eo(v)+'</text><line x1="'+PL+'" x2="'+(W-PR)+'" y1="'+yy.toFixed(1)+'" y2="'+yy.toFixed(1)+'" stroke="var(--chart-grid)"/>'; });
    var tx=X(top[0]), ty=Y(top[1]), peakLeft=tx>W-84;
    var html='<div class="dx-tip tnum" aria-live="polite">차트를 터치하거나 움직여 실거래가를 확인하세요</div>'
      +'<svg viewBox="0 0 '+W+' '+H+'" width="100%" role="img" aria-label="실거래가 차트">'+grid+yrs+bars+dots
      +(showMedianLine?'<path d="'+line+'" fill="none" stroke="var(--chart-line)" stroke-width="2" stroke-linejoin="round"/>':'')
      +'<circle cx="'+tx.toFixed(1)+'" cy="'+ty.toFixed(1)+'" r="3.5" fill="var(--up)"/><text x="'+(tx+(peakLeft?-6:6)).toFixed(1)+'" y="'+Math.max(13,ty-6).toFixed(1)+'" font-size="11" font-weight="700" text-anchor="'+(peakLeft?'end':'start')+'" fill="var(--up)">최고 '+eo(top[1])+'</text>'
      +'<line class="dx-xl" y1="'+PT+'" y2="'+(H-PB)+'" stroke="var(--chart-axis)" stroke-width="1" stroke-dasharray="2 2" style="display:none"/>'
      +'<circle class="dx-xd" r="4" fill="var(--chart-line)" stroke="var(--bg)" stroke-width="1.5" style="display:none"/></svg>'
      +'<div class="dxlegend"><span><i></i>실거래</span>'
      +(showMedianLine?'<span><i class="line"></i>최근 3개월 실거래 중위가</span>':'')
      +'<span><i class="bar"></i>거래량</span>'
      +(showMedianLine?'<span class="dxsource">최근 3개월 '+MIN_MEDIAN_TRADES+'건 이상 · 해당 월에 거래일 2일 이상</span>':'')
      +'<span class="dxsource">직거래·이상거래 제외</span></div>'
      +(hasGap?'<p class="dxgap-note">거래 기록이 없는 달은 자료 누락 여부를 별도로 확인해야 합니다.</p>':'');
    return {html:html,pts:pts,W:W};
  }
  function mountChart(el,rows,period){
    if(!el)return;
    var res=chartData(rows,period);
    el.innerHTML=res.html;
    var svg=el.querySelector('svg'), tip=el.querySelector('.dx-tip'), xl=el.querySelector('.dx-xl'), xd=el.querySelector('.dx-xd');
    if(!svg||!res.pts.length||!tip||!xl||!xd)return;
    var defTxt=tip.textContent;
    var show=function(e){
      var r=svg.getBoundingClientRect(); if(!r.width)return;
      var sx=(e.clientX-r.left)/r.width*res.W, best=res.pts[0], bd=Math.abs(best.x-sx);
      for(var i=1;i<res.pts.length;i++){ var dd=Math.abs(res.pts[i].x-sx); if(dd<bd){bd=dd;best=res.pts[i];} }
      xl.setAttribute('x1',best.x.toFixed(1)); xl.setAttribute('x2',best.x.toFixed(1)); xl.style.display='';
      xd.setAttribute('cx',best.x.toFixed(1)); xd.setAttribute('cy',best.y.toFixed(1)); xd.style.display='';
      tip.textContent=ymd(best.d)+' · '+won(best.p)+(best.f!=null?' · '+best.f+'층':'');
    };
    svg.addEventListener('pointerdown',show);
    svg.addEventListener('pointermove',function(e){ if(e.pointerType==='mouse'||e.buttons) show(e); });
    svg.addEventListener('pointerleave',function(e){ if(e.pointerType==='mouse'){ xl.style.display='none'; xd.style.display='none'; tip.textContent=defTxt; } });
  }

  function drawDx(d,j,box,selectedArea,floorMode,omitDirect,view={limit:INITIAL_TRADES,period:"3"}){
    var all=j.t||[];markOdd(all);var A=selectedArea==null?pickAb(d,j):+selectedArea;
    floorMode=floorMode||'all';omitDirect=!!omitDirect;
    var areaRows=all.filter(function(t){return ab(t[1])===A;});
    var maxFloor=areaRows.reduce(function(n,t){return Math.max(n,t[2]);},0);
    var floor1=Math.max(1,Math.floor(maxFloor/3)),floor2=Math.max(floor1,Math.floor(maxFloor*2/3));
    var rows=areaRows.filter(function(t){return (floorMode==='all'||(floorMode==='low'&&t[2]<=floor1)||(floorMode==='mid'&&t[2]>floor1&&t[2]<=floor2)||(floorMode==='high'&&t[2]>floor2))&&(!omitDirect||!bad(t));});
    var areaOptions=Array.from(new Set(all.map(function(t){return ab(t[1]);}))).sort(function(a,b){return a-b;});
    var now=koreaToday(), lcPy={}; (j.lc||[]).forEach(function(x){ lcPy[x[0]]=x[1]; });
    var chip=function(cls,val,on,label,sub){ return '<button type="button" class="dxc1 '+cls+(on?' on':'')+'" data-v="'+val+'" aria-pressed="'+on+'">'+label+(sub?'<small>'+sub+'</small>':'')+'</button>'; };
    var h='<section class="sec" data-dx="1"><h3>실거래가 <small>'+(j.tradeKind?E(j.tradeKind)+' 신고':'국토부 신고')+' · 해제 제외</small></h3>';
    if(areaOptions.length>1||areaOptions[0]!==A) h+='<div class="dxrow-bar"><span class="dxrow-cnt tnum">'+areaOptions.length+'개 평형</span></div><div class="dxrow" role="group" aria-label="평형">'+areaOptions.map(function(v){ return chip('dxa',v,v===A,areaChipLabel(v,lcPy,j.tradeKind),window.aptDxAreaText(all,v)); }).join('')+'</div>';
    if(!areaRows.length) h+='<p class="note">선택한 평형의 실거래 원본을 확인하지 못했습니다. 조회 가능한 다른 평형을 선택할 수 있습니다.</p>';
    else if(!rows.length) h+='<p class="note">선택 조건에 맞는 실거래가 없습니다.</p>';
    if(rows.length){
      var nd=rows.filter(function(t){return !bad(t);}); if(!nd.length) nd=rows;
      var last=nd[nd.length-1], peak=nd.reduce(function(a,t){return t[3]>a[3]?t:a;},nd[0]);
      var r3=nd.filter(function(t){var ms=tms(t[0]);return ms>=now-TREND_WINDOW&&ms<=now;}).map(function(t){return t[3];});
      var y3=nd.filter(function(t){var m=tms(t[0]);return m>=now-456*864e5&&m<now-365*864e5;}).map(function(t){return t[3];});
      var m3=!bad(last)&&r3.length>=MIN_MEDIAN_TRADES?med(r3):null, my=y3.length>=MIN_MEDIAN_TRADES?med(y3):null, cur=m3!=null?m3:last[3];
      // 목록·지도·상세의 대표 가격은 모두 순위 계산에 쓴 동일 평형의 d.p를 사용한다.
      // 특정 층/직거래 제외 필터를 직접 누른 경우에만 원자료의 별도 통계를 보여준다.
      var canonical=null, canonicalType=null;
      if(floorMode==='all'&&!omitDirect){
        var firstArea=pickAb(d,j), areaType=(j.lc||[]).find(function(x){return Number(x[0])===A;});
        var selectedPy=A===firstArea?d.py:areaType?Number(areaType[1]):null;
        var type=(d.types||[]).find(function(t){return Number(t.py)===selectedPy;});
        if(selectedPy===d.py&&Number(d.p)>0){ canonical=Number(d.p); canonicalType=type||d; }
        else if(type&&Number(type.p)>0){ canonical=Number(type.p); canonicalType=type; }
      }
      var shown=canonical!=null?canonical:cur;
      var method=canonical==null
        ?m3!=null?'최근 90일 정상거래 중위 · '+r3.length+'건':'마지막 정상 실거래 · '+ymd(last[0])
        :window.LIVE_ON&&(canonicalType.n3||0)>=MIN_MEDIAN_TRADES
          ?'최근 90일 정상 중개거래 '+canonicalType.n3+'건 중위 · 순위·상세 동일 시세'
          :window.LIVE_ON?'최근 12개월 보정 시세 · 순위·상세 동일 시세':'고정 기준 시세 · 순위·상세 동일 시세';
      var priceDate=canonical!=null&&window.LIVEP_AT?' · 기준일 '+window.LIVEP_AT:'';
      var drift=canonical!=null&&m3!=null&&Math.abs(canonical-m3)>=100
        ?'<div class="mini tnum" style="margin-bottom:8px">상세 조회 원자료의 최근 90일 중위 '+won(m3)+' · 순위 데이터와 집계시점 또는 제외 기준이 달라 참고값으로만 표시</div>':'';
      var pill=function(txt,v){ return '<span class="dxpill '+(v>=0?'up':'dn')+'">'+txt+' <b>'+(v>=0?'▲':'▼')+' '+Math.abs(v*100).toFixed(1)+'%</b></span>'; };
      h+='<div class="dxhero"><div class="lbl">'+method+priceDate+(floorMode!=='all'||omitDirect?' · 필터 적용':'')+'</div>'
        +'<div class="big tnum">'+won(shown)+'</div><div class="pills">'
        +(shown>=peak[3]?'<span class="dxpill up"><b>최고가와 동일</b></span>':pill('최고가 대비',shown/peak[3]-1))
        +(my!=null&&m3!=null?pill('1년 전 대비',m3/my-1):'')+'</div>'
        +drift+'<div class="mini tnum">최고 <b>'+won(peak[3])+'</b> '+ymd(peak[0])+' · '+peak[2]+'층</div></div>'
        +'<div class="dxseg dxp" role="group" aria-label="기간">'+['3','5','all'].map(function(p){return '<button type="button" data-p="'+p+'" aria-pressed="'+(p===view.period)+'"'+(p===view.period?' class="on"':'')+'>'+(p==='all'?'전체':p+'년')+'</button>';}).join('')+'</div>'
        +'<div class="dxc"></div>';
    }
    // 층별: 누르면 그 층만(다시 누르면 전체)
    var aNd=areaRows.filter(function(t){return !bad(t)&&tms(t[0])>=now-365*864e5;});
    if(maxFloor>=3&&aNd.length>=3){
      var G=[['low','저층','1~'+floor1+'층'],['mid','중층',(floor1+1)+'~'+floor2+'층'],['high','고층',(floor2+1)+'층~']];
      h+='<h4 class="dxh">층별 가격 <small>최근 12개월 중위 · 누르면 그 층만</small></h4><div class="dxtiles tnum">'
        +G.map(function(g){ var v=aNd.filter(function(t){return g[0]==='low'?t[2]<=floor1:g[0]==='mid'?t[2]>floor1&&t[2]<=floor2:t[2]>floor2;}).map(function(t){return t[3];});
          return '<button type="button" class="dxtile dxf'+(floorMode===g[0]?' on':'')+'" data-v="'+g[0]+'"><span>'+g[1]+' <small>'+g[2]+'</small></span><b>'+(v.length?won(med(v)):'—')+'</b><small>'+v.length+'건</small></button>'; }).join('')+'</div>';
    }
    // 최근 실거래 3건 + 더보기
    var mx=0, flag=rows.map(function(t){ var n=t[3]>mx&&!bad(t); if(!bad(t)) mx=Math.max(mx,t[3]); return n; });
    var list=rows.map(function(t,i){return [t,flag[i]];}).reverse();
    var tr=function(n){ return list.slice(0,n).map(function(x){ var t=x[0]; return '<div class="dxr"><div class="l"><div class="dx-head"><b>'+won(t[3])+'</b>'+(x[1]?' <i class="nw">신고가</i>':'')+(t[4]?' <i class="dg">직거래</i>':t[5]?' <i class="dg">이상 거래 의심</i>':'')+'</div><span>'+ymd(t[0])+' · '+t[2]+'층 · 전용 '+t[1]+'㎡</span></div></div>'; }).join(''); };
    if(areaRows.length) h+='<div class="dxh dxhrow"><span>최근 실거래 <small>'+rows.length.toLocaleString()+'건</small></span><label class="dxtg"><input class="dxndirect" type="checkbox" '+(omitDirect?'checked':'')+'>직거래·이상거래 빼기</label></div>'
      +'<div class="dxl dxt tnum">'+tr(view.limit)+'</div>'
      +(list.length>view.limit?'<button type="button" class="dxmore dxm">실거래 '+(list.length-view.limit).toLocaleString()+'건 더보기</button>':'');
    h+='</section>';
    // 같은 동 전체 평당 시세 순위
    var me=(j.sourceKey||lkey(d)||'').split('|').slice(2).join('|');
    var nb=(j.nb||[]).filter(function(x){return x[4]==null||x[4]>=100||x[0]===me;});
    var nbHtml='';
    if(nb.length>1){
      var at=-1; nb.forEach(function(x,i){ if(x[0]===me) at=i; });
      var dong=String(d.area).split(' ').pop(), show=nb.slice(0,5);
      var NBROW=function(x){ var i=nb.indexOf(x), sub=[x[4]?Number(x[4]).toLocaleString()+'세대':'',/^\d{4}$/.test(String(x[5]||'').trim())?String(x[5]).trim()+'년 입주':''].filter(Boolean).join(' · ')||'—';
          return '<div class="dxr'+(x[0]===me?' me':'')+'"><em class="no">'+(i+1)+'</em><div class="l"><div class="dx-head"><b>'+E(x[0])+'</b>'+(x[0]===me?' <i class="tag">이 단지</i>':'')+'</div><span>'+sub+'</span></div><div class="r">'+Math.round(x[2]/x[1]).toLocaleString()+'만<small>평당</small></div></div>'; };
      var nbRows=show.map(NBROW).join('')+(at>=5?'<div class="dx-sep" aria-hidden="true">···</div>'+NBROW(nb[at]):'');
      nbHtml='<section class="sec" data-dx="1" data-dx-nb="1"><h3>'+E(dong)+' 평당 시세 순위 <small>가격대 무관 · 100세대 이상</small></h3>'
        +(at>=0?'<p class="dxk"><b>'+nb.length+'곳 중 '+(at+1)+'위</b></p>':'')
        +'<div class="dxl dxnb tnum">'+nbRows+'</div>'+(nb.length>(at>=5?6:show.length)?'<button type="button" class="dxmore dxnbm">'+E(dong)+' '+nb.length+'곳 전체 보기</button>':'')+'<p class="note">단지마다 거래가 가장 많은 평형의 실거래 환산 시세 ÷ 평. 작은 평형 위주 단지는 평당가가 높게 나와요.</p></section>';
    }
    var panel=box.closest('#body'), nbSlot=panel&&panel.querySelector('.dslot-nb');
    if(nbSlot){ box.innerHTML=h; nbSlot.innerHTML=nbHtml; }
    else box.innerHTML=h+nbHtml;
    if(rows.length) mountChart(box.querySelector('.dxc'),rows,view.period==='all'?'all':+view.period);
    var redraw=function(area,fm){ drawDx(d,j,box,area,fm,omitDirect,{limit:INITIAL_TRADES,period:view.period}); };
    box.querySelectorAll('.dxa').forEach(function(b){ b.onclick=function(){ if(+b.dataset.v!==A) redraw(+b.dataset.v,'all'); }; });
    box.querySelectorAll('.dxf').forEach(function(b){ b.onclick=function(){ redraw(A,floorMode===b.dataset.v?'all':b.dataset.v); }; });
    var nd0=box.querySelector('.dxndirect');
    if(nd0) nd0.onchange=function(){
      var panel=box.closest('#body'), top=nd0.getBoundingClientRect().top;
      var areaStrip=box.querySelector('.dxrow'), areaScroll=areaStrip?.scrollLeft||0;
      drawDx(d,j,box,A,floorMode,nd0.checked,view);
      var checkbox=box.querySelector('.dxndirect'), newStrip=box.querySelector('.dxrow');
      if(newStrip)newStrip.scrollLeft=areaScroll;
      if(panel)panel.scrollTop+=checkbox.getBoundingClientRect().top-top;
      checkbox.focus({preventScroll:true});
    };
    box.querySelectorAll('[data-dx-unit]').forEach(function(b){var go=function(){drawDx(d,j,box,+b.dataset.dxUnit,'all',false);};b.onclick=go;b.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();go();}};});
    box.querySelectorAll('.dxp button').forEach(function(b){ b.onclick=function(){
      box.querySelectorAll('.dxp button').forEach(function(o){ o.setAttribute('aria-pressed','false'); o.classList.remove('on'); });
      b.setAttribute('aria-pressed','true'); b.classList.add('on');
      view.period=b.dataset.p;
      mountChart(box.querySelector('.dxc'),rows,view.period==='all'?'all':+view.period); }; });
    var nbHost=nbSlot||box, nbm=nbHost.querySelector('.dxnbm');
    if(nbm) nbm.onclick=function(){ nbHost.querySelector('.dxnb').innerHTML=nb.map(NBROW).join(''); nbm.remove(); };
    var more=box.querySelector('.dxm');
    if(more) more.onclick=function(){
      view.limit+=20;
      box.querySelector('.dxt').innerHTML=tr(view.limit);
      if(view.limit>=list.length) more.remove();
      else more.textContent='실거래 '+(list.length-view.limit).toLocaleString()+'건 더보기';
    };
    var rowStrip=box.querySelector('.dxrow');
    if(rowStrip&&typeof syncScrollEnd==='function') requestAnimationFrame(function(){ syncScrollEnd(rowStrip); });
  }

  // 같은 실거래 원본을 상세 화면과 '실거래 차트' 메뉴에서 재사용한다.
  window.APTDXChart=function(d,j,el){
    if(!el)return;
    var all=Array.isArray(j&&j.t)?j.t:[], A=pickAb(d,j||{}), rows=all.filter(function(t){return ab(t[1])===A;});
    markOdd(rows);
    if(!rows.length){el.innerHTML='<p class="ru-warning">해당 평형의 실거래 원본을 확인하지 못했습니다.</p>';return;}
    el.innerHTML='<div class="dxseg dxp" role="group" aria-label="실거래 차트 기간"><button type="button" data-p="3" class="on" aria-pressed="true">3년</button><button type="button" data-p="5" aria-pressed="false">5년</button><button type="button" data-p="all" aria-pressed="false">전체</button></div><div class="dxc"></div>';
    mountChart(el.querySelector('.dxc'),rows,3);
    el.querySelectorAll('.dxp button').forEach(function(btn){btn.onclick=function(){
      el.querySelectorAll('.dxp button').forEach(function(x){x.classList.remove('on');x.setAttribute('aria-pressed','false');});
      btn.classList.add('on');btn.setAttribute('aria-pressed','true');
      mountChart(el.querySelector('.dxc'),rows,btn.dataset.p==='all'?'all':Number(btn.dataset.p));
    };});
  };
  window.APTDX=function(d,body){
    if(!body)return;
    var k=lkey(d);
    var slot=body.querySelector('.dslot-dx');
    var box=slot&&slot.querySelector('.dxbox');
    if(!box){
      body.querySelectorAll('.dxbox').forEach(function(x){x.remove();});
      box=document.createElement('div');box.className='dxbox';
      if(slot)slot.appendChild(box);
      else{var id=body.querySelector('.identity');(id&&id.nextSibling)?id.parentNode.insertBefore(box,id.nextSibling):body.appendChild(box);}
    }
    var loading=function(){box.innerHTML='<section class="sec" data-dx="1"><h3>실거래가 <small>과거 거래 및 가격 추이</small></h3><p class="note">실거래 차트 불러오는 중…</p></section>';};
    var error=function(msg){if(!box.isConnected)return;
      box.innerHTML='<section class="sec" data-dx="1"><h3>실거래가 <small>가격 추이</small></h3><p class="note">'+E(msg)+'</p><button type="button" class="dx-retry">실거래 차트 다시 불러오기</button></section>';
      var btn=box.querySelector('.dx-retry');if(btn)btn.onclick=function(){window.APTDX(d,body);};
      if(window.aptLayout)aptLayout(body);
    };
    loading();
    if(window.aptLoadMarket)window.aptLoadMarket().then(m=>{if(!box.isConnected||body.querySelector('.mc-detail'))return;const wrap=document.createElement('div');wrap.innerHTML=m.detail(d,D);const section=wrap.firstElementChild;if(!section)return;const b=document.createElement('button');b.type='button';b.className='mc-chip';b.style.minHeight='44px';b.textContent='지역 대비 상승률·순위 분석';b.onclick=()=>m.open(d);section.append(b);const ms=body.querySelector('.dslot-market');if(ms)ms.replaceChildren(section);else box.after(section);if(window.aptLayout)aptLayout(body);}).catch(()=>{});
    if(!k){error('단지 식별정보를 찾지 못해 실거래 차트를 표시할 수 없습니다.');return;}
    var done=function(j){if(!box.isConnected)return;
      if(!j||!Array.isArray(j.t)){error('실거래 응답이 올바르지 않습니다.');return;}
      if(!j.t.length){error('이 단지의 실거래 원본을 확인하지 못했습니다.');return;}
      try{drawDx(d,j,box);window.APT_DX_INFO=window.APT_DX_INFO||{};window.APT_DX_INFO[k]=j;if(window.AP1X)window.AP1X.onDx(d,j,body);if(window.aptLayout)aptLayout(body);}
      catch(e){console.error('apt-dx chart render failed',e);error('실거래 자료를 받았지만 차트를 표시하지 못했습니다.');}
    };
    if(CACHE[k])return done(CACHE[k]);
    fetch('/api/apt-dx?v=5&k='+encodeURIComponent(k)).then(function(r){if(!r.ok)throw Error('HTTP '+r.status);return r.json();})
      .then(function(j){if(Array.isArray(j?.t)&&j.t.length)CACHE[k]=j;done(j);})
      .catch(function(e){console.warn('apt-dx request failed',k,e);error('실거래 정보를 불러오지 못했습니다. 데이터가 없다는 뜻은 아닙니다.');});
  };

  window.APTRACE=function(){
    if(window.RACE_LOADING) return; window.RACE_LOADING=1;
    fetch('/api/apt-race?v=3').then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(m){ if(!m||!Object.keys(m).length) throw 0;
      window.RACE=m||{};
      D.forEach(function(d){ var a=m[lkey(d)]||[], r=null; for(var i=0;i<a.length;i++){ if(Math.abs(a[i][0]-d.py)<=1&&(!r||Math.abs(a[i][0]-d.py)<Math.abs(r[0]-d.py))) r=a[i]; } d.rc=r?r[2]/r[1]-1:null; d.rcAmt=r?r[2]-r[1]:null; d.rcN=r?r[3]:null; });
      if(window.aptRerenderList) window.aptRerenderList();
    }).catch(function(){ window.RACE_LOADING=0; });
  };
})();
