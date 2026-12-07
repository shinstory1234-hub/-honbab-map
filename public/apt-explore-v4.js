
(function(){
"use strict";
const $=s=>document.querySelector(s),content=$("#content"),frame=$("#engine"),fmt=n=>Number(n).toLocaleString("ko-KR"),esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const icons={explore:'<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>',saved:'<path d="M20.8 8.5c0 4.1-8.8 10.1-8.8 10.1S3.2 12.6 3.2 8.5a4.5 4.5 0 0 1 8.8-1.3 4.5 4.5 0 0 1 8.8 1.3z"/>',compare:'<path d="M5 4h5v16H5zM14 8h5v12h-5z"/>',market:'<path d="M4 4v16h16M7 15l4-5 4 3 5-7M16 6h4v4"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',filter:'<path d="M4 6h16M4 12h16M4 18h16M8 3v6M15 9v6M10 15v6"/>',back:'<path d="m15 5-7 7 7 7"/>',share:'<path d="M12 15V3m-4 4 4-4 4 4M5 12v8h14v-8"/>'};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[k]+'</svg>';
const caps=[[6,"6억 이하"],[10,"6~10억"],[15,"10~15억"],[20,"15~20억"],[25,"20~25억"],[30,"25~30억"],[35,"30억 이상"]];
let cap=Number(new URLSearchParams(location.search).get("cap"))||6;if(!caps.some(x=>x[0]===cap))cap=6;
let view="explore",filter={q:"",f:"all",pb:"all",size:"all",age:"all",sort:"rank"},limit=50,api=null,menus=null,chosen=[],lastList=null,detail=null,detailReturn="explore",generation=0,toastTimer=0,queryTimer=0,scrollBack=0,engineError=false;
const capLabel=()=>caps.find(x=>x[0]===cap)[1];
function notify(t){$("#toast").textContent=t;$("#toast").hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("#toast").hidden=true,2300);}
function setURL(){const u=new URL(location.href);u.searchParams.set("cap",cap);if(view==="detail"&&detail)u.searchParams.set("apt",detail.key);else u.searchParams.delete("apt");history.replaceState(null,"",u.pathname+u.search);}
function navigation(){const current=view==="detail"||view==="tools"?"explore":view;$("#nav").innerHTML=[["explore","탐색"],["map","지도"],["saved","관심"],["compare","비교"]].map(([k,l])=>'<button data-view="'+k+'" '+(k===current?'aria-current="page"':'')+'>'+icon(k)+l+(k==="compare"&&chosen.length?'<span class="num">'+chosen.length+'</span>':'')+'</button>').join("");$("#market").innerHTML=icon("market")+"시장차트";}
function budget(){return '<div class="budget" role="group" aria-label="매매 예산">'+caps.map(([n,t])=>'<button data-cap="'+n+'" aria-pressed="'+(n===cap)+'">'+t+'</button>').join("")+'</div>'}
function intro(title,sub,search){return '<div class="intro"><div><h1>'+esc(title)+'</h1><p>'+esc(sub)+'</p></div>'+(search?'<label class="search">'+icon("search")+'<input id="q" type="search" aria-label="단지명 또는 지역 검색" placeholder="단지명, 동네, 역 이름 검색" value="'+esc(filter.q)+'"><button data-act="clear" aria-label="검색어 지우기" '+(!filter.q?'hidden':'')+'>×</button></label>':'')+'</div>'}
function options(key,items){return '<select data-filter="'+key+'" aria-label="'+({pb:"가격",size:"평형",age:"연식",f:"유형",sort:"정렬"}[key])+'" class="'+(key==="sort"?"sort":filter[key]!=="all"?"active":"")+'">'+items.map(([v,l])=>'<option value="'+esc(v)+'" '+(filter[key]===v?'selected':'')+'>'+esc(l)+'</option>').join("")+'</select>'}
function filters(){if(!menus)return "";return '<div class="filterline">'+["pb","size","age","f"].map(k=>options(k,menus[k])).join("")+'<button class="tool" data-tool="filter">'+icon("filter")+'상세 조건</button><button class="tool" data-tool="filters">거래 조건</button><button class="reset" data-act="reset">초기화</button></div>'}
function frameOff(){frame.className="";frame.tabIndex=-1;}
function frameOn(kind){frame.className="on "+(kind==="detail"?"detailframe":"");frame.tabIndex=0;}
function loadEngine(){
 const g=++generation;api=null;menus=null;engineError=false;frameOff();frame.src="/apt-map-fast.html?cap="+cap+"&engine=1";render();
 let attempts=0;const timer=setInterval(()=>{if(g!==generation){clearInterval(timer);return;}try{const a=frame.contentWindow.APTNew;if(a?.ready()){api=a;menus=a.menus();clearInterval(timer);$("#date").textContent=a.date()+" · 순위용 추정 시세";const key=new URLSearchParams(location.search).get("apt");if(key&&view==="explore"){const found=api.find(key);if(found){openDetail(found.i);return;}}render();return;}}catch(e){}if(++attempts>=180){clearInterval(timer);engineError=true;render();}},250);
}
function requestList(){if(!api)return null;const opts={...filter,limit};if(view==="saved")opts.f="fav";try{return api.list(opts)}catch(e){console.error(e);return null;}}
function titleFor(){return view==="saved"?"관심 단지":"아파트 탐색"}
function loading(){return '<div class="status"><b>'+(engineError?"자료를 불러오지 못했습니다":"단지 자료를 불러오는 중입니다")+'</b>'+(engineError?'<button class="more" data-act="retry">다시 시도</button>':'가격대별 평가와 실거래 자료를 준비하고 있습니다.')+'</div>'}
function tags(d){return (d.tags||[]).slice(0,3).join(" · ")}
function price(d){return (d.warning?"추정 ":"")+d.priceLabel}
function favButton(d,large=false){return '<button class="'+(large?"":"iconbtn fav")+'" data-fav="'+d.i+'" aria-pressed="'+d.fav+'" aria-label="'+(d.fav?"관심 해제":"관심 저장")+'">'+icon("saved")+(large?(d.fav?"저장됨":"관심 저장"):"")+'</button>'}
function compareButton(d,large=false){let yes=chosen.some(x=>x.i===d.i);return '<button class="'+(large?"":"iconbtn")+'" data-compare="'+d.i+'" aria-pressed="'+yes+'" aria-label="'+(yes?"비교 해제":"비교에 담기")+'">'+icon("compare")+(large?(yes?"담김":"비교 담기"):"")+'</button>'}
function feature(d){return '<article class="feature"><button class="feature-main" data-detail="'+d.i+'"><div class="feature-head"><span class="rank-tag"><b>'+fmt(d.rank)+'</b>위</span><span class="score">'+Number(d.score).toFixed(1)+'점</span></div><h3>'+esc(d.name)+'</h3><div class="area">'+esc(d.area)+'</div><div class="feature-price">'+esc(price(d))+'</div><div class="feature-meta">'+esc(d.py)+'평 · '+esc(d.year)+'년 · '+fmt(d.units)+'세대</div>'+(d.warning?'<span class="warning">시세 근거 확인 필요</span>':'')+'</button><div class="feature-footer">'+favButton(d,true)+compareButton(d,true)+'</div></article>'}
function row(d){return '<article class="result" data-row="'+d.i+'"><span class="rank '+(d.rank<=3?"toprank":"")+'">'+fmt(d.rank)+'<small>위</small></span><div class="property"><button data-detail="'+d.i+'">'+esc(d.name)+'</button><div class="area">'+esc(d.area)+'</div><div class="tags">'+esc(tags(d))+'</div></div><div class="price">'+esc(price(d))+'<small>'+esc(d.py)+'평 · '+esc(d.opt||d.reg)+'</small>'+(d.warning?'<span class="warning">시세 확인</span>':'')+'</div><div class="score">'+Number(d.score).toFixed(1)+'<small>점</small></div><div class="station">'+esc(d.station||"가까운 역 정보 없음")+' '+esc(d.distance)+'</div><div class="actions">'+favButton(d)+compareButton(d)+'</div></article>'}
function resultsHTML(list){
 if(!list)return loading();
 const showcase=view==="explore"&&filter.sort==="rank"&&!filter.q&&["f","pb","size","age"].every(k=>filter[k]==="all")&&list.rows.length>=3&&list.rows.slice(0,3).every((d,i)=>d.rank===i+1);
 const top=showcase?list.rows.slice(0,3):[],rows=showcase?list.rows.slice(3):list.rows;
 return (showcase?'<div class="sectiontitle"><h2>추천 상위 3개 단지</h2></div><div class="featured">'+top.map(feature).join("")+'</div>':'')+
 '<div class="sectiontitle"><div><h2>'+(view==="saved"?"저장한 단지":"단지 순위")+'</h2><p>'+fmt(list.complexes)+'개 단지 · '+fmt(list.types)+'개 평형</p></div>'+options("sort",menus.sort)+'</div>'+
 (rows.length?'<div class="table"><div class="thead"><span>추천 순위</span><span>단지</span><span>추정 시세</span><span>평가점수</span><span>가까운 역</span><span></span></div>'+rows.map(row).join("")+'</div>':'<div class="status"><b>조건에 맞는 단지가 없습니다.</b>검색어 또는 조건을 변경해 보세요.</div>')+
 (list.total>list.rows.length?'<button class="more" data-act="more">'+fmt(Math.min(100,list.total-list.rows.length))+'개 더 보기 · '+fmt(list.total-list.rows.length)+'개 남음</button>':'');
}
function renderExplore(){frameOff();const list=requestList();lastList=list;content.innerHTML=intro(titleFor(),capLabel()+" · 수도권 아파트",true)+budget()+filters()+'<section id="results">'+resultsHTML(list)+'</section>'}
function refresh(){if(view!=="explore"&&view!=="saved"){render();return;}const list=requestList();lastList=list;const target=$("#results");if(target)target.innerHTML=resultsHTML(list);else render();}
function renderMap(){content.innerHTML=intro("지도 탐색",capLabel()+" · 수도권 아파트",true)+budget()+filters()+'<div class="framehead"><p>지도에서 단지를 선택하면 상세 분석을 열 수 있습니다.</p></div>';if(api){frameOn("map");api.mapFilter(filter);}else{frameOff();content.insertAdjacentHTML("beforeend",loading());}}
function renderCompare(){frameOff();const ds=chosen.map(x=>api?.record(x.i)).filter(Boolean);content.innerHTML=intro("단지 비교",capLabel()+" · 최대 3개 단지 비교",false)+budget()+(ds.length?'<div class="compare-wrap"><table class="compare-table"><thead><tr><th>단지</th>'+ds.map(d=>'<th><button data-detail="'+d.i+'">'+esc(d.name)+'</button><div class="area">'+esc(d.area)+'</div><button class="remove" data-compare="'+d.i+'">제거</button></th>').join("")+'</tr></thead><tbody>'+[
 ["추천 순위",d=>fmt(d.rank)+"위"],["평가점수",d=>Number(d.score).toFixed(1)+"점"],["추정 시세",d=>price(d)],["평형",d=>d.py+"평"],["준공연도",d=>d.year+"년"],["세대수",d=>fmt(d.units)+"세대"],["역 접근",d=>d.station+" "+d.distance],["입지 점수",d=>Number(d.loc).toFixed(1)+" / 100"],["필요 자금",d=>d.needValue+" · "+d.need],["시세 근거",d=>d.evidence||"자료 없음"]].map(([label,get],i)=>'<tr><td>'+label+'</td>'+ds.map(d=>'<td class="'+(i===1||i===2?"big":"")+'">'+esc(get(d))+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>':'<div class="compare-empty">탐색 화면에서 비교할 단지를 담아 주세요.<br><button class="more" data-view="explore">단지 탐색</button></div>')}
function renderDetail(){
 if(!detail||!api){setView("explore");return;}const d=detail;content.innerHTML='<button class="detailback" data-act="back">'+icon("back")+'이전 화면</button><div class="detailtitle"><div><div class="rank-tag"><b>'+fmt(d.rank)+'</b>위 · '+esc(capLabel())+'</div><h1>'+esc(d.name)+'</h1><div class="area">'+esc(d.area)+' · '+esc(d.year)+'년 · '+fmt(d.units)+'세대</div></div><div class="detailactions">'+favButton(d,true)+compareButton(d,true)+'<button data-act="share">'+icon("share")+'공유</button></div></div><div class="kpis">'+[
 [d.opt?"지금 필요한 돈":"순위용 추정 시세",d.fullPrice,d.py+"평 · "+(d.opt||d.reg)+(d.opt?" · 시세 "+d.marketPrice:"")+(d.warning?" · 시세 근거 확인 필요":"")],["평가점수",Number(d.score).toFixed(1)+"점",capLabel()+" 순위 기준"],["입지 점수",Number(d.loc).toFixed(1),"/ 100"],[d.need,d.needValue,d.needNote]].map(([l,v,n])=>'<div class="kpi"><label>'+esc(l)+'</label><b>'+esc(v)+'</b><small>'+esc(n)+'</small></div>').join("")+'</div>'+
 (d.types?.length>1?'<div class="types"><label>평형 선택</label>'+d.types.map(t=>'<button data-detail="'+t.i+'" aria-current="'+(t.i===d.i)+'">'+esc(t.py)+'평 · '+esc(t.price)+(t.warning?' ⚠':'')+'</button>').join("")+'</div>':'')+
 '<div class="detailsection">실거래 · 입지 · 투자 분석</div>';frameOn("detail");api.detail(d.i);
}
function renderTools(){content.innerHTML='<button class="detailback" data-act="back">'+icon("back")+'단지 탐색</button><div class="framehead"><h2>분석 도구</h2></div>';frameOn("tools")}
function render(){navigation();if(view==="explore"||view==="saved")renderExplore();else if(view==="map")renderMap();else if(view==="compare")renderCompare();else if(view==="detail")renderDetail();else renderTools();}
function setView(v){if(!["explore","map","saved","compare"].includes(v))return;view=v;detail=null;setURL();render();window.scrollTo(0,0);}
function openDetail(i){if(!api)return;const d=api.record(i);if(!d)return;if(view!=="detail"){detailReturn=view;scrollBack=window.scrollY;}view="detail";detail=d;setURL();render();window.scrollTo(0,0);}
function back(){const v=view==="detail"?detailReturn:"explore";view=v;detail=null;setURL();render();window.scrollTo(0,scrollBack);}
function changeCap(n){if(n===cap)return;cap=n;filter={q:filter.q,f:"all",pb:"all",size:"all",age:"all",sort:"rank"};limit=50;chosen=[];detail=null;if(view==="detail"||view==="tools")view="explore";setURL();loadEngine();window.scrollTo(0,0);}
function updateActions(){navigation();if(view==="detail"&&detail){detail=api.record(detail.i);const a=$(".detailactions");if(a)a.innerHTML=favButton(detail,true)+compareButton(detail,true)+'<button data-act="share">'+icon("share")+'공유</button>';}else if(view==="compare")renderCompare();else refresh();}
document.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b){const r=e.target.closest("[data-row]");if(r)openDetail(Number(r.dataset.row));return;}
 if(b.dataset.view){setView(b.dataset.view);return;}if(b.dataset.cap){changeCap(Number(b.dataset.cap));return;}if(b.dataset.detail!==undefined){openDetail(Number(b.dataset.detail));return;}
 if(b.dataset.fav!==undefined){if(!api)return;const yes=api.favorite(Number(b.dataset.fav));notify(yes?"관심 단지에 저장했습니다.":"관심 단지에서 해제했습니다.");updateActions();return;}
 if(b.dataset.compare!==undefined){if(!api)return;const i=Number(b.dataset.compare),n=chosen.findIndex(x=>x.i===i);if(n>=0)chosen.splice(n,1);else if(chosen.length>=3){notify("최대 3개 단지까지 비교할 수 있습니다.");return;}else{chosen.push({i});notify("비교에 담았습니다.");}updateActions();return;}
 if(b.dataset.tool){if(!api){notify("자료 준비 후 이용할 수 있습니다.");return;}view="tools";render();api.tools(b.dataset.tool);window.scrollTo(0,0);return;}
 switch(b.dataset.act){case "clear":filter.q="";limit=50;render();$("#q")?.focus();break;case "reset":filter={q:"",f:"all",pb:"all",size:"all",age:"all",sort:"rank"};limit=50;if(api)try{api.reset?.()}catch(e){}render();break;case "more":limit+=100;refresh();break;case "back":back();break;case "retry":loadEngine();break;case "share":if(navigator.share)navigator.share({title:detail.name,url:location.href}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(location.href).then(()=>notify("링크를 복사했습니다.")).catch(()=>notify("주소창 링크를 복사해 주세요."));else notify("주소창 링크를 복사해 주세요.");break;}
});
document.addEventListener("input",e=>{if(e.target.id!=="q")return;filter.q=e.target.value;const clear=document.querySelector('[data-act="clear"]');if(clear)clear.hidden=!filter.q;limit=50;clearTimeout(queryTimer);queryTimer=setTimeout(()=>{if(view==="map"&&api)api.mapFilter(filter);else refresh();},180);});
document.addEventListener("change",e=>{const k=e.target.dataset.filter;if(!k)return;filter[k]=e.target.value;limit=50;if(k!=="sort")e.target.classList.toggle("active",filter[k]!=="all");if(view==="map"&&api)api.mapFilter(filter);else refresh();});
$("#home").onclick=()=>{filter={q:"",f:"all",pb:"all",size:"all",age:"all",sort:"rank"};limit=50;setView("explore")};
$("#market").onclick=()=>{if(!api){notify("자료 준비 후 이용할 수 있습니다.");return;}view="map";render();api.market();window.scrollTo(0,0);};
$("#method").onclick=()=>{if(!api){$("#notice").showModal();return;}view="tools";render();api.method();window.scrollTo(0,0);};
window.addEventListener("message",e=>{if(e.origin!==location.origin||e.source!==frame.contentWindow)return;if(e.data?.type==="aptnew-select"&&view==="map")openDetail(Number(e.data.i));if(e.data?.type==="aptnew-refresh")refresh();});
$("#accept").onchange=()=>$("#agree").disabled=!$("#accept").checked;
$("#agree").onclick=()=>{try{localStorage.setItem("apt6_notice_v1","yes")}catch(e){}$("#notice").close();if(!frame.getAttribute("src"))loadEngine();};
$("#notice").addEventListener("cancel",e=>e.preventDefault());
let seen=false;try{seen=localStorage.getItem("apt6_notice_v1")==="yes"}catch(e){}
navigation();render();if(seen)loadEngine();else $("#notice").showModal();
})();
