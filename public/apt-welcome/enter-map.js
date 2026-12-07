// Progressive, same-document entry into the existing map engine.
// The map retains its own bundles, direct links and normal navigation fallback.
let shellPromise, warmTimer;
const warmed=new Set();
function preloadScript(url,priority='auto'){if(warmed.has(url))return;warmed.add(url);const link=document.createElement('link');link.rel='preload';link.as='script';link.fetchPriority=priority;link.href=url;link.onerror=()=>{warmed.delete(url);link.remove();};document.head.append(link);}
function warmAssets(html,cap){const match=html.match(new RegExp('(?:\\{|,)"?'+Number(cap)+'"?:(\\[[^\\]]+\\])'));if(!match)return;try{for(const file of JSON.parse(match[1]))if(/^apt-assets\/[a-f0-9]+\.js$/.test(file)||/^(apt-live6?|apt-geo)\.js$/.test(file))preloadScript('/'+file,'low');}catch{}}
export function warmMap(cap){
  if(!shellPromise) shellPromise=fetch('/apt-map-fast.html',{credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('Map shell unavailable');return r.text();}).catch(e=>{shellPromise=null;throw e;});
  if(cap!=null){clearTimeout(warmTimer);warmTimer=setTimeout(()=>{shellPromise?.then(html=>{const m=html.match(/<link[^>]*rel="preload"[^>]*href="([^"]*maps\/sdk\.js[^\"]*)"/);if(m)preloadScript(m[1].replaceAll('&amp;','&'));preloadScript('/api/apt-first?cap='+encodeURIComponent(cap),'high');if(!navigator.connection?.saveData)warmAssets(html,cap);}).catch(()=>{});},180);}
  return shellPromise;
}
const scriptFrom=(source)=>{
  const s=document.createElement('script');
  for(const a of source.attributes)s.setAttribute(a.name,a.value);
  if(!source.src)s.textContent=source.textContent;
  return s;
};
const externalScript=(source,ordered=false)=>{
  const s=scriptFrom(source);
  if(ordered)s.async=false;
  const done=new Promise((resolve,reject)=>{s.onload=resolve;s.onerror=()=>reject(Error('Map script unavailable: '+source.getAttribute('src')));});
  document.head.append(s);return done;
};
// Capture only the existing map artwork; keep the same palette through the handoff.
export function makeMapHandoff(atlas, pin){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return null;
  const scene=atlas.querySelector('.scene'),svg=scene?.querySelector('svg');
  if(!svg||!atlas.clientWidth||!atlas.clientHeight)return null;
  const box=atlas.getBoundingClientRect(),w=document.documentElement.clientWidth,h=window.innerHeight;
  const center=pin?.getBoundingClientRect();
  const x=center?center.left:w/2,y=center?center.top:h/2;
  const overlay=document.createElement('div');
  overlay.setAttribute('aria-hidden','true');
  Object.assign(overlay.style,{position:'fixed',inset:'0',zIndex:'999',overflow:'hidden',pointerEvents:'none',background:getComputedStyle(scene).backgroundColor});
  const artwork=document.createElement('div');
  Object.assign(artwork.style,{position:'absolute',inset:'0',transformOrigin:x+'px '+y+'px',willChange:'transform'});
  const copy=svg.cloneNode(true);
  Object.assign(copy.style,{position:'absolute',left:box.left+'px',top:box.top+'px',width:scene.offsetWidth+'px',height:scene.offsetHeight+'px',transformOrigin:'0 0',transform:getComputedStyle(scene).transform});
  const sourcePaths=svg.querySelectorAll('path'),clonePaths=copy.querySelectorAll('path');
  sourcePaths.forEach((p,i)=>{const c=getComputedStyle(p),out=clonePaths[i];for(const k of ['fill','fillRule','stroke','strokeWidth','strokeLinejoin','vectorEffect'])out.style[k]=c[k];});
  artwork.append(copy);
  if(pin){const dot=document.createElement('span');Object.assign(dot.style,{position:'absolute',left:x+'px',top:y+'px',width:'10px',height:'10px',border:'2px solid white',borderRadius:'50%',background:'#0066ff',boxShadow:'0 0 0 1px #0066ff',transform:'translate(-50%,-50%)'});artwork.append(dot);}
  overlay.append(artwork);
  const tint=document.createElement('div');Object.assign(tint.style,{position:'absolute',inset:'0',background:'linear-gradient(180deg, transparent 65%, '+getComputedStyle(document.body).backgroundColor+' 100%)',opacity:'.35'});overlay.append(tint);
  return {overlay,artwork,x,y,w,h,active:!!pin};
}
function revealMap(handoff){
  if(!handoff)return;
  const {overlay}=handoff;
  // A transition is decoration, never a readiness gate. Reveal the real shell immediately.
  overlay.animate([{opacity:1},{opacity:0}],{duration:180,easing:'ease-out',fill:'forwards'}).finished.catch(()=>{}).then(()=>overlay.remove());
}
export async function enterMap(target,leaveWelcome,handoff){
  const url=new URL(target,location.href);
  if(url.origin!==location.origin)throw Error('Map URL must be same origin');
  const html=await warmMap();
  warmAssets(html,url.searchParams.get('cap')||6);
  const next=new DOMParser().parseFromString(html,'text/html');
  const bodyScripts=[...next.body.querySelectorAll('script')],headScripts=[...next.head.querySelectorAll('script')];
  const boot=bodyScripts.find(s=>s.textContent.includes('document.write')&&s.textContent.includes('__APT_LOAD_START'));
  if(!boot||!next.getElementById('map')||!next.getElementById('noticeGate')||!next.getElementById('body'))throw Error('Unknown map shell');
  const link=document.querySelector('link[rel="stylesheet"][href*="pretendard"]');
  const copiedHead=[...next.head.children].filter(n=>n.tagName!=='SCRIPT'&&!(link&&n.tagName==='LINK'&&n.getAttribute('href')?.includes('pretendard')));
  const scripts=[...headScripts,...bodyScripts];
  for(const s of scripts)s.remove();
  leaveWelcome();
  const previous=new URL(location.href);previous.searchParams.set('welcome','1');
  history.replaceState({...history.state,aptWelcome:true},'',previous);
  history.pushState({aptMap:true},'',url.pathname+url.search+url.hash);
  // A return to the intro reloads it cleanly rather than retaining stale global map listeners.
  addEventListener('popstate',e=>{if(e.state?.aptWelcome){e.stopImmediatePropagation();location.reload();}},true);
  document.cookie='aptmap_welcome_seen=1; Max-Age=31536000; Path=/; SameSite=Lax';
  document.body.removeAttribute('data-entering');
  const inFlight=[...document.head.querySelectorAll('link[rel="preload"][as="script"]')].filter(n=>!copiedHead.some(c=>c.tagName==='LINK'&&c.getAttribute('href')===n.getAttribute('href')));
  document.head.replaceChildren(...(link?[link]:[]),...copiedHead,...inFlight);
  document.documentElement.removeAttribute('class');
  document.body.replaceChildren(...next.body.childNodes);
  if(handoff){document.body.append(handoff.overlay);const {artwork,x,y,w,h,active}=handoff;artwork.animate([{transform:'translate(0,0) scale(1)'},{transform:'translate('+(active?(w/2-x):0)+'px,'+(active?(h*.45-y):0)+'px) scale('+(active?1.65:1.08)+')'}],{duration:180,easing:'ease-out',fill:'forwards'});}
  window.scrollTo(0,0);
  const queued=[];
  for(const source of scripts){
    if(source===boot){
      // The generated classic bootstrap uses document.write only to enqueue
      // ordered, defer data bundles. Collect those tags without resetting the document.
      const write=document.write;
      try{document.write=(...parts)=>{
        const fragment=new DOMParser().parseFromString(parts.join(''),'text/html');
        for(const child of fragment.querySelectorAll('script[src][data-apt]')){
          const u=new URL(child.getAttribute('src'),location.href);
          if(u.origin!==location.origin)throw Error('Unexpected map asset origin');
          queued.push(child);
        }
      };document.head.append(scriptFrom(source));}
      finally{document.write=write;}
      if(!queued.length)throw Error('Map bootstrap did not enqueue assets');
    }else if(source.hasAttribute('src')){
      externalScript(source).catch(()=>{});
    }else document.head.append(scriptFrom(source));
  }
  revealMap(handoff);
  await Promise.all(queued.map(s=>externalScript(s,true)));
  if(window.__aptLoadFailed)throw Error('Map data load failed');
}
