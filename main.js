(() => {
// Keep root links usable when someone opens the downloaded site from disk.
if(location.protocol==='file:'){
 for(const link of document.querySelectorAll('a[href]')){
  const href=link.getAttribute('href');
  if(/^(?:\.\/|\.\.\/|(?:\.\.\/)?(?:works|contacts)\/)(?:#.*)?$/.test(href)){
   link.setAttribute('href',href.replace(/#.*$/,'')+'index.html'+link.hash);
  }
 }
}else if(/^https?:$/.test(location.protocol)&&location.pathname.endsWith('/index.html')){
 // GitHub Pages also serves the explicit filename; clean it up without a reload.
 history.replaceState(history.state,'',location.pathname.slice(0,-'index.html'.length)+location.search+location.hash);
}
const photoSelector='.hero-visual img, .work-image img, #full-image';
const galleryControls='.strip-wrap .arrow, #viewer button';
const failedPhotos=new Set();
let retryTimer,retrySerial=0;
function markPhotoFailure(image){
 if(!image.matches(photoSelector)||!image.getAttribute('src'))return;
 const width=Number(image.getAttribute('width')),height=Number(image.getAttribute('height'));
 if(width>0&&height>0)image.parentElement.style.setProperty('--failed-photo-ratio',`${width} / ${height}`);
 image.classList.add('photo-unavailable');failedPhotos.add(image);
}
document.addEventListener('error',e=>{
 if(e.target instanceof HTMLImageElement)markPhotoFailure(e.target);
},true);
document.addEventListener('load',e=>{
 const image=e.target;
 if(image instanceof HTMLImageElement&&image.naturalWidth&&image.matches(photoSelector)){
  failedPhotos.delete(image);image.classList.remove('photo-unavailable');
 }
},true);
for(const image of document.querySelectorAll(photoSelector)){
 image.draggable=false;
 if(image.complete&&!image.naturalWidth)markPhotoFailure(image);
}
document.addEventListener('contextmenu',e=>{
 if(e.target.closest(photoSelector+', .work-image')&&(e.pointerType==='touch'||matchMedia('(pointer:coarse)').matches))e.preventDefault();
});
document.addEventListener('dragstart',e=>{
 if(e.target.closest(photoSelector+', .work-image'))e.preventDefault();
});
document.addEventListener('mousedown',e=>{
 // A mouse press on the arrows must not start a selection dragged into page text.
 // This does not cancel click or keyboard focus.
 if(e.button===0&&e.target.closest(galleryControls))e.preventDefault();
});
function retryPhotos(){
 if(!navigator.onLine)return;
 for(const image of failedPhotos){
  if(!image.isConnected||!image.getAttribute('src')){failedPhotos.delete(image);continue;}
  if(!image.complete||image.naturalWidth)continue;
  const url=new URL(image.src);
  url.searchParams.set('mmk-photo-retry',`${Date.now()}-${++retrySerial}`);
  image.src=url.href;
 }
}
window.addEventListener('online',()=>{
 clearTimeout(retryTimer);retryPhotos();
 if(failedPhotos.size)retryTimer=setTimeout(retryPhotos,2500);
});
let stripObserver, touchHandlers;
function init(){
 stripObserver?.disconnect();
 touchHandlers?.abort();
 const activeMain=document.querySelector('main:not([hidden])'); if(!activeMain)return;
 const cards=[...activeMain.querySelectorAll('[data-photo]')], viewer=document.querySelector('#viewer'), image=document.querySelector('#full-image'), prev=document.querySelector('#prev'), next=document.querySelector('#next');let index=0,opener=null,swipe=null;
 if(!viewer||!image||!prev||!next)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let photoAnimation;
 function display(i){
  if(i<0||i>=cards.length)return;
  const a=cards[i];index=i;
  photoAnimation?.cancel();failedPhotos.delete(image);image.classList.remove('photo-unavailable');image.src=a.href;image.alt=a.querySelector('img').alt;prev.disabled=i===0;next.disabled=i===cards.length-1;
  if(!viewer.open||typeof image.animate!=='function'||reduced.matches)return;
  image.decode().then(()=>{
   if(!viewer.open||index!==i||image.src!==a.href||reduced.matches)return;
   photoAnimation=image.animate([{opacity:.65},{opacity:1}],{duration:260,easing:'ease-out'});
  }).catch(()=>{});
 }
 for(const a of cards)a.onclick=e=>{if(typeof viewer.showModal!=='function'||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();opener=a;display(cards.indexOf(a));viewer.showModal();document.querySelector('#close').focus();};
 prev.onclick=()=>display(index-1);next.onclick=()=>display(index+1);document.querySelector('#close').onclick=()=>viewer.close();viewer.onclose=()=>{swipe=null;image.removeAttribute('src');opener?.focus({preventScroll:true})};viewer.onkeydown=e=>{if(e.key==='ArrowLeft'){e.preventDefault();display(index-1)}if(e.key==='ArrowRight'){e.preventDefault();display(index+1)}};
 // Preserve native pinch zoom. Only an unzoomed, one-finger horizontal swipe changes photos.
 const zoomed=()=> (window.visualViewport?.scale ?? 1)>1.01;
 touchHandlers=new AbortController();
 const touchOptions={passive:true,signal:touchHandlers.signal};
 viewer.addEventListener('touchstart',e=>{
  swipe=null;
  if(e.target!==image||e.touches.length!==1||zoomed())return;
  const {identifier,clientX,clientY}=e.touches[0];swipe={identifier,clientX,clientY};
 },touchOptions);
 viewer.addEventListener('touchmove',e=>{if(e.touches.length!==1||zoomed())swipe=null;},touchOptions);
 viewer.addEventListener('touchcancel',()=>{swipe=null;},touchOptions);
 viewer.addEventListener('touchend',e=>{
  const start=swipe;swipe=null;
  if(!start||e.touches.length!==0||e.changedTouches.length!==1||zoomed())return;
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
 // Contact rows stay stationary when focus moves after an external mail or phone prompt.
 document.querySelectorAll('.editorial-head,.service-grid article,.steps article,.production-detail,.portfolio .section-head>div,.bottom-call .call-copy,.mosaic .work').forEach(el=>observer.observe(el));
}
