// Progressive, same-document entry into the existing map engine.
// The map retains its own bundles, direct links and normal navigation fallback.
let shellPromise;
export function warmMap(){
  if(!shellPromise) shellPromise=fetch('/apt-map-fast.html',{credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('Map shell unavailable');return r.text();}).catch(e=>{shellPromise=null;throw e;});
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
export async function enterMap(target,leaveWelcome){
  const url=new URL(target,location.href);
  if(url.origin!==location.origin)throw Error('Map URL must be same origin');
  const html=await warmMap();
  const next=new DOMParser().parseFromString(html,'text/html');
  const bodyScripts=[...next.body.querySelectorAll('script')],headScripts=[...next.head.querySelectorAll('script')];
  const boot=bodyScripts.find(s=>s.textContent.includes('document.write')&&s.textContent.includes('__APT_LOAD_START'));
  if(!boot||!next.getElementById('map')||!next.getElementById('noticeGate')||!next.getElementById('body'))throw Error('Unknown map shell');
  const link=document.querySelector('link[rel="stylesheet"][href*="pretendard"]');
  const copiedHead=[...next.head.children].filter(n=>n.tagName!=='SCRIPT'&&!(link&&n.tagName==='LINK'&&n.getAttribute('href')?.includes('pretendard')));
  const scripts=[...headScripts,...bodyScripts];
  for(const s of scripts)s.remove();
  leaveWelcome();
  history.replaceState({...history.state,aptWelcome:true},'',location.href);
  history.pushState({aptMap:true},'',url.pathname+url.search+url.hash);
  // A return to the intro reloads it cleanly rather than retaining stale global map listeners.
  addEventListener('popstate',e=>{if(e.state?.aptWelcome){e.stopImmediatePropagation();location.reload();}},true);
  document.cookie='aptmap_welcome_seen=1; Max-Age=31536000; Path=/; SameSite=Lax';
  document.body.removeAttribute('data-entering');
  document.head.replaceChildren(...(link?[link]:[]),...copiedHead);
  document.documentElement.removeAttribute('class');
  document.body.replaceChildren(...next.body.childNodes);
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
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.body.animate([{opacity:.75},{opacity:1}],{duration:200,easing:'ease-out'});
  await Promise.all(queued.map(s=>externalScript(s,true)));
  if(window.__aptLoadFailed)throw Error('Map data load failed');
}
