(() => {
// Keep root links usable when someone opens the downloaded site from disk.
if(location.protocol==='file:'){
 for(const link of document.querySelectorAll('a[href="./"],a[href^="./#"]')){
  link.setAttribute('href','index.html'+link.hash);
 }
}else if(/^https?:$/.test(location.protocol)&&location.pathname.endsWith('/index.html')){
 // GitHub Pages also serves the explicit filename; clean it up without a reload.
 history.replaceState(history.state,'',location.pathname.slice(0,-'index.html'.length)+location.search+location.hash);
}
let stripObserver, touchHandlers;
function init(){
 stripObserver?.disconnect();
 touchHandlers?.abort();
 const activeMain=document.querySelector('main:not([hidden])'); if(!activeMain)return;
 const cards=[...activeMain.querySelectorAll('[data-photo]')], viewer=document.querySelector('#viewer'), image=document.querySelector('#full-image'), prev=document.querySelector('#prev'), next=document.querySelector('#next');let index=0,opener=null,swipe=null,pinch=null,scale=1,x=0,y=0;
 if(!viewer||!image||!prev||!next)return;
 const frame=image.closest('.viewer-photo')||document.createElement('div');
 if(!frame.isConnected){frame.className='viewer-photo';image.replaceWith(frame);frame.append(image);}
 function zoom(value,dx=0,dy=0){
  scale=Math.max(1,Math.min(4,value));
  const w=frame.clientWidth,h=frame.clientHeight,fit=Math.min(w/(image.naturalWidth||w||1),h/(image.naturalHeight||h||1));
  const bx=Math.max(0,((image.naturalWidth*fit||w)*scale-w)/2),by=Math.max(0,((image.naturalHeight*fit||h)*scale-h)/2);
  x=Math.max(-bx,Math.min(bx,dx));y=Math.max(-by,Math.min(by,dy));
  image.style.transform=scale===1?'':`translate(${x}px,${y}px) scale(${scale})`;
 }
 const reset=()=>{swipe=null;pinch=null;zoom(1);};
 image.draggable=false;
 image.oncontextmenu=e=>{if(e.pointerType==='touch'||matchMedia('(pointer:coarse)').matches){swipe=null;e.preventDefault();}};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let photoAnimation;
 function display(i){
  if(i<0||i>=cards.length)return;
  const a=cards[i];index=i;reset();
  photoAnimation?.cancel();image.src=a.href;image.alt=a.querySelector('img').alt;prev.disabled=i===0;next.disabled=i===cards.length-1;
  if(!viewer.open||typeof image.animate!=='function'||reduced.matches)return;
  image.decode().then(()=>{
   if(!viewer.open||index!==i||image.src!==a.href||reduced.matches)return;
   photoAnimation=image.animate([{opacity:.65},{opacity:1}],{duration:260,easing:'ease-out'});
  }).catch(()=>{});
 }
 for(const a of cards)a.onclick=e=>{if(typeof viewer.showModal!=='function'||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();opener=a;display(cards.indexOf(a));viewer.showModal();document.querySelector('#close').focus();};
 prev.onclick=()=>display(index-1);next.onclick=()=>display(index+1);document.querySelector('#close').onclick=()=>viewer.close();viewer.onclose=()=>{reset();image.removeAttribute('src');opener?.focus({preventScroll:true})};viewer.onkeydown=e=>{if(e.key==='ArrowLeft'){e.preventDefault();display(index-1)}if(e.key==='ArrowRight'){e.preventDefault();display(index+1)}};
 // Pinch only the photo, not the Safari viewport behind the dialog.
 const distance=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
 const midpoint=(a,b)=>[(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2];
 touchHandlers=new AbortController();
 const touchOptions={passive:true,signal:touchHandlers.signal};
 frame.addEventListener('gesturestart',e=>e.preventDefault(),{signal:touchHandlers.signal});
 frame.addEventListener('touchstart',e=>{
  swipe=null;pinch=null;
  if(e.touches.length===2){
   const [a,b]=e.touches,[cx,cy]=midpoint(a,b),r=frame.getBoundingClientRect();
   pinch={scale,d:distance(a,b)||1,cx,cy,ox:cx-r.left-r.width/2-x,oy:cy-r.top-r.height/2-y,x,y};
  }else if(e.touches.length===1){
   const {identifier,clientX,clientY}=e.touches[0];swipe={identifier,clientX,clientY,x,y,pan:scale>1};
  }
 },touchOptions);
 frame.addEventListener('touchmove',e=>{
  if(pinch&&e.touches.length===2){
   if(e.cancelable)e.preventDefault();
   const [a,b]=e.touches,[cx,cy]=midpoint(a,b),nextScale=Math.max(1,Math.min(4,pinch.scale*distance(a,b)/pinch.d)),ratio=nextScale/pinch.scale;
   zoom(nextScale,pinch.x+cx-pinch.cx+(1-ratio)*pinch.ox,pinch.y+cy-pinch.cy+(1-ratio)*pinch.oy);
  }else if(swipe?.pan&&e.touches.length===1){
   const t=e.touches[0];if(t.identifier===swipe.identifier)zoom(scale,swipe.x+t.clientX-swipe.clientX,swipe.y+t.clientY-swipe.clientY);
  }
 },{passive:false,signal:touchHandlers.signal});
 frame.addEventListener('touchcancel',()=>{swipe=null;pinch=null;},touchOptions);
 frame.addEventListener('touchend',e=>{
  const start=swipe;swipe=null;pinch=null;
  if(!start||start.pan||scale>1||e.touches.length!==0||e.changedTouches.length!==1)return;
  const end=e.changedTouches[0];if(end.identifier!==start.identifier)return;
  const dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
  if(Math.abs(dx)>50&&Math.abs(dx)>1.5*Math.abs(dy))display(index+(dx<0?1:-1));
 },touchOptions);
 const strip=activeMain.querySelector('.photo-strip');if(strip){const left=activeMain.querySelector('[data-scroll="-1"]'),right=activeMain.querySelector('[data-scroll="1"]');const update=()=>{left.disabled=strip.scrollLeft<2;right.disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-2};for(const b of [left,right])b.onclick=()=>{const direction=Number(b.dataset.scroll),behavior=matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';if(matchMedia('(max-width:680px)').matches){const base=strip.getBoundingClientRect().left;const positions=[...strip.querySelectorAll('.work')].map(el=>el.getBoundingClientRect().left-base+strip.scrollLeft);const target=direction>0?positions.find(x=>x>strip.scrollLeft+3):positions.slice().reverse().find(x=>x<strip.scrollLeft-3);strip.scrollTo({left:target??(direction>0?strip.scrollWidth:0),behavior});}else strip.scrollBy({left:direction*strip.clientWidth*.85,behavior});};strip.onscroll=update;if(typeof ResizeObserver!=='undefined'){stripObserver=new ResizeObserver(update);stripObserver.observe(strip);}else window.addEventListener('resize',update,{passive:true});update();}
}
window.initMMK=init;init();
})();

// Separate links for opening calls/mail and explicit clipboard controls.
let copyTimer;
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-copy]');if(!b)return;
 const value=b.dataset.copy;let copied=false;
 try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(value);copied=true;}}catch{}
 if(!copied){const t=document.createElement('textarea');t.value=value;t.style.cssText='position:fixed;left:-9999px;top:0';document.body.append(t);t.select();try{copied=document.execCommand('copy')}catch{}t.remove();b.focus();}
 const status=document.querySelector('.copy-status');if(status){status.classList.toggle('copy-error',!copied);status.textContent=copied?'Скопировано: '+value:'Не удалось скопировать. Выделите текст и скопируйте вручную.';}
 document.querySelectorAll('.copy-btn.copied').forEach(x=>{x.classList.remove('copied');x.querySelector('span').textContent='Копировать'});
 if(copied){b.classList.add('copied');b.querySelector('span').textContent='Скопировано';}
 clearTimeout(copyTimer);copyTimer=setTimeout(()=>{if(status)status.textContent='';b.classList.remove('copied');b.querySelector('span').textContent='Копировать'},2400);
});

// Reveal once. Content remains visible even with scripts or motion disabled.
if('IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>{
  let order=0;
  for(const {target,isIntersecting} of entries){
   if(!isIntersecting)continue;
   observer.unobserve(target);
   target.style.setProperty('--mmk-delay',`${Math.min(order++,3)*35}ms`);
   target.classList.add('mmk-revealed');
  }
 },{threshold:0,rootMargin:'0px 0px -28px 0px'});
 document.querySelectorAll('.editorial-head,.service-grid article,.steps article,.production-detail,.portfolio .section-head>div,.bottom-call .call-copy,.contact-grid article,.mosaic .work').forEach(el=>observer.observe(el));
}
