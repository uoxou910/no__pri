(async()=>{'use strict';const S=window.SiteD,{ $, $$, esc,norm,api,cardImage,buildCharacterNav,theme,toast}=S;
const layoutKey='freca_site_c_layout_v1';
let listMode=false;
try{listMode=localStorage.getItem(layoutKey)==='list';}catch(_){}

function thumbUrl(url,size='w480'){
 const src=String(url||'');
 const id=src.match(/[?&]id=([a-zA-Z0-9_-]+)/)?.[1]||
  src.match(/\/file\/d\/([a-zA-Z0-9_-]+)/)?.[1];
 return id?'https://drive.google.com/thumbnail?id='+encodeURIComponent(id)+'&sz='+size:src;
}
// Drive's file-view and download URLs can fail in an <img> on mobile Safari.
 // Request the same thumbnail endpoint as the working list, at a larger size.
function loadZoomImage(card,picture){
 const img=$('#full-image'),original=card.image_url,local=offline?.imageURL(card);
 const listImg=picture.querySelector('img');
 const candidates=[...new Set([local!==original?local:null,thumbUrl(original,'w1600'),original,thumbUrl(original),listImg?.currentSrc].filter(Boolean))];
 let index=0;
 img.style.visibility='hidden';
 const active=()=>!zoomOverlay.classList.contains('hidden')&&!zoomOverlay.classList.contains('apple-zoom-closing');
 const cleanup=()=>{img.onload=null;img.onerror=null;};
 const next=()=>{
  if(!active()){cleanup();return;}
  if(index>=candidates.length){cleanup();closeZoom();toast('画像を読み込めませんでした');return;}
  img.src=candidates[index++];
 };
 img.onload=()=>{cleanup();img.style.visibility='';};
 img.onerror=next;
 next();
}
function initialPublicColors(){return S.readColors();}
const offline=window.FrecaOffline;
let freshData=null,onlineLoad=false,lastRefresh=0;
let cards=[],colors=initialPublicColors(),character='',query='',lastCardsUpdated='';const wideGrid=window.matchMedia('(min-width: 1400px)');
function dateUpdate(){
 const timestamps=[Date.parse(lastCardsUpdated||''),...cards.map(x=>Date.parse(x.updated_at||x.created_at||''))].filter(Number.isFinite);
 if(!timestamps.length)return '更新:未記録';
 const d=new Date(Math.max(...timestamps));
 return `更新:${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
}
const DESIGN_KEY='no__pri_apple_design_trial_v1';
let appleTrial=true;try{appleTrial=localStorage.getItem(DESIGN_KEY)!=='off';}catch(_){}
document.body.classList.toggle('apple-design',appleTrial);
$('#app').innerHTML=`<header class="app-header"><div class="title-bar"><div class="header-inner"><div class="app-title">${esc(window.FRECA_CONFIG?.appName||'フレカ置き場')}</div><div class="view-header-actions"><span class="header-date" id="update"></span><button class="hamburger" id="menu-toggle" type="button" aria-label="メニューを開く" aria-expanded="false"><svg class="hamburger-lines" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="2" y="5" width="20" height="2"/><rect x="2" y="11" width="20" height="2"/><rect x="2" y="17" width="20" height="2"/></svg></button></div></div></div></header><div class="menu-scrim" id="menu-scrim"></div><nav class="hamburger-panel" id="hamburger-panel" aria-label="メニュー"><a href="edit.html">管理画面へ切替</a><button type="button" id="public-layout-toggle">${listMode?'サムネイル表示に切替':'リスト表示に切替'}</button><a href="./?refresh=1" data-freca-refresh>再読み込み</a><a href="#" id="offline-save">オフライン保存</a><a href="#" id="offline-clear" hidden style="display:none">保存データを削除</a><div id="offline-status" role="status" aria-live="polite" style="padding:8px 16px;font-size:12px;color:#736e7a;line-height:1.6"></div><button type="button" id="apple-design-toggle"></button><div class="freca-build" style="margin-top:auto;padding:12px 16px 0;color:#99939f;font-size:10px;line-height:1.4;font-weight:400;text-align:left">Build ${document.querySelector('meta[name="freca-release"]')?.content||'不明'}</div></nav><button class="drawer-close" id="drawer-close" type="button" aria-label="メニューを閉じる" aria-hidden="true">×</button><div class="container search-dock"><label class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 5 5"/></svg><input id="query" type="search" placeholder="コーデ名で検索" autocomplete="off" spellcheck="false"></label></div><div id="character-navigation"></div><main class="container"><div class="card-grid animated-grid" id="grid"></div><div class="infinite-loader" id="infinite-loader" role="status" aria-live="polite" hidden><span class="infinite-loader-dot" aria-hidden="true"></span>続きを表示中…</div></main><div class="overlay hidden" id="overlay"><img id="full-image" alt="フレカ拡大"><button class="overlay-close" id="close" aria-label="閉じる">×</button></div>`;
const menuBtn=$('#menu-toggle'),menuPanel=$('#hamburger-panel'),menuScrim=$('#menu-scrim');
const drawerClose=$('#drawer-close');
function positionClose(){const r=menuBtn.getBoundingClientRect();Object.assign(drawerClose.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});}
function toggleMenu(open){
 if(open)positionClose();
 menuBtn.setAttribute('aria-expanded',String(open));
 menuPanel.classList.toggle('is-open',open);menuScrim.classList.toggle('is-open',open);
 drawerClose.classList.toggle('is-open',open);drawerClose.setAttribute('aria-hidden',String(!open));
 if(open)drawerClose.focus({preventScroll:true});else menuBtn.focus({preventScroll:true});
}
window.addEventListener('resize',()=>{if(menuPanel.classList.contains('is-open'))positionClose();});
menuBtn.onclick=()=>toggleMenu(!menuPanel.classList.contains('is-open'));
menuScrim.onclick=()=>toggleMenu(false);
$('#drawer-close').onclick=()=>toggleMenu(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false);});
const navRoot=$('#character-navigation');
const nav=buildCharacterNav(c=>{character=c;render();},{colors});navRoot.innerHTML=nav.html;const navActions=nav.init(navRoot);
const trialButton=$('#apple-design-toggle'),navInner=navRoot.querySelector('.bottom-nav-inner');
if(navInner)navInner.querySelectorAll('.bottom-all,.bottom-char').forEach(btn=>{const label=document.createElement('span');label.className='nav-label';label.textContent=btn.textContent;btn.replaceChildren(label);});
const lens=document.createElement('span');lens.className='apple-nav-lens';lens.setAttribute('aria-hidden','true');navInner?.prepend(lens);
function updateLens(){
 if(!appleTrial||!navInner||!navInner.clientWidth){lens.classList.remove('ready');return;}
 const active=navInner.querySelector('.active[data-char]');
 if(!active){lens.classList.remove('ready');return;}
 const a=active.getBoundingClientRect(),b=navInner.getBoundingClientRect();
 lens.style.setProperty('--lens-x',(a.left-b.left)+'px');lens.style.setProperty('--lens-y',(a.top-b.top)+'px');
 lens.style.setProperty('--lens-w',a.width+'px');lens.style.setProperty('--lens-h',a.height+'px');lens.classList.add('ready');
}
function applyTrial(){
 document.body.classList.toggle('apple-design',appleTrial);
 document.documentElement.classList.toggle('is-installed-webapp',appleTrial&&(navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches));
 trialButton.textContent=appleTrial?'従来デザインに戻す':'Apple風デザインを試す';
 trialButton.setAttribute('aria-pressed',String(appleTrial));updateLens();
}
trialButton.onclick=()=>{appleTrial=!appleTrial;try{localStorage.setItem(DESIGN_KEY,appleTrial?'on':'off');}catch(_){}applyTrial();};
navRoot.addEventListener('click',()=>requestAnimationFrame(updateLens));
navRoot.querySelector('.nav-scroller')?.addEventListener('scroll',updateLens,{passive:true});
window.addEventListener('resize',updateLens,{passive:true});applyTrial();

// Keep the data load single-shot, but progressively append visible DOM cards.
// At six columns each append is four full rows (24 cards); otherwise 20.
const grid=$('#grid'),loadTrigger=$('#infinite-loader'),layoutToggle=$('#public-layout-toggle');
grid.classList.toggle('freca-list-mode',listMode);
layoutToggle.onclick=()=>{
 listMode=!listMode;
 try{localStorage.setItem(layoutKey,listMode?'list':'grid');}catch(_){}
 grid.classList.toggle('freca-list-mode',listMode);
 layoutToggle.textContent=listMode?'サムネイル表示に切替':'リスト表示に切替';
 toggleMenu(false);
 window.scrollTo({top:0,behavior:'instant'});
 render();
};
let filteredCards=[],renderedCount=0;
const batchSize=()=>listMode?24:wideGrid.matches?24:12;
function cardMarkup(x,i,offset){
 const saved=offline?.isSaved(x),local=offline?.imageURL(x);
 const src=saved?local:(thumbUrl(x.image_url));
 if(listMode){
  const listSrc=saved?src:thumbUrl(x.image_url,'w160');
  const image=!listSrc?'<div class="empty-image" aria-hidden="true"></div>':(offset+i)<2?`<img src="${esc(listSrc)}" alt="${esc(x.code)}" loading="eager" fetchpriority="high" decoding="async">`:cardImage(listSrc,x.code);
  return `<article class="freca-card" data-id="${esc(x.id)}"><div class="card-picture" data-id="${esc(x.id)}" role="button" tabindex="0" aria-label="${esc(x.chara+' '+x.code)}を拡大">${image}</div><div class="card-detail"><div class="card-chara">${esc(x.chara)}</div><div class="card-code">${esc(x.code)}</div></div><div class="freca-row-actions"><span class="offline-saved-check"${saved?'':' hidden'} title="オフライン保存済み" aria-label="オフライン保存済み"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8 3 3 6-6"/></svg></span></div></article>`;
 }
 return `<article class="freca-card" data-id="${esc(x.id)}" style="--stagger:${Math.min(i,9)*32}ms"><div class="card-picture" data-id="${esc(x.id)}">${(offset+i)<2&&src?`<img src="${esc(src)}" alt="${esc(x.code)}" loading="eager" fetchpriority="high" decoding="async">`:cardImage(src,x.code)}<span class="offline-saved-check"${saved?'':' hidden'} title="オフライン保存済み" aria-label="オフライン保存済み"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8 3 3 6-6"/></svg></span></div><div class="card-detail"><div class="card-chara">${esc(x.chara)}</div><div class="card-code">${esc(x.code)}</div></div></article>`;
}
function maybeLoadNext(){
 if(renderedCount>=filteredCards.length)return;
 if(loadTrigger.getBoundingClientRect().top<innerHeight+650)appendNextBatch();
}
function appendNextBatch(){
 if(renderedCount>=filteredCards.length)return;
 const start=renderedCount,size=batchSize();
 const remainder=start%size;
 const count=remainder?size-remainder:size;
 const next=filteredCards.slice(start,start+count);
 if(!next.length)return;
 grid.insertAdjacentHTML('beforeend',next.map((x,i)=>cardMarkup(x,i,start)).join(''));
 renderedCount+=next.length;
 loadTrigger.hidden=renderedCount>=filteredCards.length;
 if(!loadTrigger.hidden)requestAnimationFrame(maybeLoadNext);
}
function render(){
 const normalizedQuery=norm(query);
 filteredCards=cards.filter(x=>(!character||x.chara===character)&&(!query||norm(x.code).includes(normalizedQuery)));
 renderedCount=0;
 grid.innerHTML=filteredCards.length?'':'<div class="placeholder-panel">カードがありません</div>';
 loadTrigger.hidden=!filteredCards.length;
 if(filteredCards.length)appendNextBatch();
}
// The sentinel automatically requests the next batch near the viewport.
if('IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>{
  if(entries.some(entry=>entry.isIntersecting))appendNextBatch();
 },{rootMargin:'650px 0px'});
 observer.observe(loadTrigger);
}else{
 window.addEventListener('scroll',maybeLoadNext,{passive:true});
 window.addEventListener('resize',maybeLoadNext,{passive:true});
}
wideGrid.addEventListener('change',()=>{
 if(renderedCount<filteredCards.length&&renderedCount%batchSize())appendNextBatch();
});
grid.addEventListener('click',event=>{
 const picture=event.target.closest('.card-picture')||(listMode?event.target.closest('.freca-card')?.querySelector('.card-picture'):null);
 if(!picture||!grid.contains(picture))return;
 const card=cards.find(x=>String(x.id)===picture.dataset.id);
 if(!card?.image_url)return;
 openZoom();
 loadZoomImage(card,picture);
});
grid.addEventListener('keydown',event=>{
 if(!listMode||!event.target.matches('.card-picture')||!['Enter',' '].includes(event.key))return;
 event.preventDefault();event.target.click();
});
let searchTimer;
$('#query').addEventListener('input',e=>{
 query=e.target.value;
 clearTimeout(searchTimer);
 if(!e.isComposing)searchTimer=setTimeout(render,100);
});
$('#query').addEventListener('compositionend',e=>{
 query=e.target.value;clearTimeout(searchTimer);searchTimer=setTimeout(render,100);
});const zoomOverlay=$('#overlay'),zoomImage=$('#full-image');
let zoomMotion=null,zoomSequence=0;
// Touch-only image zoom. The close button and the page itself never scale.
let pinchScale=1, pinchX=0, pinchY=0, pinchStart=null, pinchFrame=0, pinchSuppressUntil=0;
const pinchPoints=new Map();
function resetPinch(){
 pinchPoints.clear();pinchStart=null;cancelAnimationFrame(pinchFrame);pinchFrame=0;
 pinchScale=1;pinchX=pinchY=0;pinchSuppressUntil=0;zoomImage.style.removeProperty('transform');
}
function pinchPaint(){
 pinchFrame=0;
 zoomImage.style.transform='translate3d('+pinchX+'px,'+pinchY+'px,0) scale('+pinchScale+')';
}
function pinchSnapshot(){
 const points=[...pinchPoints.values()];
 if(!points.length){pinchStart=null;return;}
 const a=points[0],b=points[1],r=zoomOverlay.getBoundingClientRect(),ir=zoomImage.getBoundingClientRect();
 pinchStart={x:b?(a.x+b.x)/2:a.x,y:b?(a.y+b.y)/2:a.y,d:b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):0,scale:pinchScale,tx:pinchX,ty:pinchY,cx:(ir.left+ir.right)/2-pinchX,cy:(ir.top+ir.bottom)/2-pinchY,w:zoomImage.offsetWidth,h:zoomImage.offsetHeight,vw:r.width,vh:r.height};
}
zoomOverlay.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch'&&e.pointerType!=='pen'||e.target.closest('#close')||zoomOverlay.classList.contains('hidden')||zoomOverlay.classList.contains('apple-zoom-closing'))return;
 if(pinchPoints.size>=2)return;
 if(zoomMotion){zoomMotion.cancel();zoomMotion=null;}
 if(pinchFrame){cancelAnimationFrame(pinchFrame);pinchPaint();}
 pinchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});
 try{e.target.setPointerCapture(e.pointerId);}catch(_){}
 if(pinchPoints.size===2)pinchSuppressUntil=performance.now()+500;
 pinchSnapshot();
});
zoomOverlay.addEventListener('pointermove',e=>{
 if(!pinchPoints.has(e.pointerId)||!pinchStart)return;
 pinchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});
 const [a,b]=pinchPoints.values(),s=pinchStart;
 const x=b?(a.x+b.x)/2:a.x,y=b?(a.y+b.y)/2:a.y;
 if(!b&&Math.hypot(x-s.x,y-s.y)<3&&pinchScale===s.scale)return;
 const scale=b&&s.d?Math.max(1,Math.min(5,s.scale*Math.hypot(a.x-b.x,a.y-b.y)/s.d)):s.scale;
 const ratio=scale/s.scale;
 const maxX=Math.max(0,(s.w*scale-s.vw)/2),maxY=Math.max(0,(s.h*scale-s.vh)/2);
 const clamp=(v,max)=>Math.max(-max,Math.min(max,v));
 pinchScale=scale;
 // The original display position is fixed, even when the image overflows at 1x.
 // Only a manually enlarged image can be panned.
 if(scale===1){
  pinchX=0;pinchY=0;
 }else{
  pinchX=clamp(x-s.cx-(s.x-s.cx-s.tx)*ratio,maxX);
  pinchY=clamp(y-s.cy-(s.y-s.cy-s.ty)*ratio,maxY);
 }
 if(b||Math.hypot(x-s.x,y-s.y)>5)pinchSuppressUntil=performance.now()+500;
 if(!pinchFrame)pinchFrame=requestAnimationFrame(pinchPaint);
});
function pinchEnd(e){
 if(!pinchPoints.delete(e.pointerId))return;
 if(pinchSuppressUntil)pinchSuppressUntil=performance.now()+350;
 if(pinchFrame){cancelAnimationFrame(pinchFrame);pinchPaint();}
 pinchSnapshot();
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])zoomOverlay.addEventListener(event,pinchEnd);
zoomOverlay.addEventListener('click',e=>{
 if(!e.target.closest('#close')&&performance.now()<pinchSuppressUntil){e.preventDefault();e.stopImmediatePropagation();}
},true);
window.addEventListener('resize',()=>{if(!zoomOverlay.classList.contains('hidden'))resetPinch();});

const motionAllowed=()=>appleTrial&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&typeof zoomImage.animate==='function';
function openZoom(){
 ++zoomSequence;zoomMotion?.cancel();zoomMotion=null;resetPinch();
 zoomOverlay.classList.remove('apple-zoom-closing','hidden');
 if(!motionAllowed())return;
 zoomMotion=zoomImage.animate([{transform:'scale(.86)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:260,easing:'cubic-bezier(.22,1,.36,1)'});
}
function closeZoom(){
 if(zoomOverlay.classList.contains('hidden')||zoomOverlay.classList.contains('apple-zoom-closing'))return;
 const seq=++zoomSequence;
 if(!motionAllowed()){zoomMotion?.cancel();zoomOverlay.classList.remove('apple-zoom-closing');zoomOverlay.classList.add('hidden');resetPinch();return;}
 const from=getComputedStyle(zoomImage).transform,alpha=getComputedStyle(zoomImage).opacity;
 zoomMotion?.cancel();zoomOverlay.classList.add('apple-zoom-closing');
 zoomMotion=zoomImage.animate([{transform:from,opacity:alpha},{transform:'scale(.92)',opacity:0}],{duration:220,easing:'cubic-bezier(.22,1,.36,1)',fill:'forwards'});
 const finish=()=>{if(seq!==zoomSequence)return;zoomOverlay.classList.add('hidden');zoomOverlay.classList.remove('apple-zoom-closing');zoomMotion?.cancel();resetPinch();};
 zoomMotion.finished.then(finish,()=>{});
}
$('#close').onclick=closeZoom;zoomOverlay.onclick=e=>{if(e.target.id==='overlay')closeZoom();};document.addEventListener('keydown',e=>{if(e.key==='Escape')closeZoom();});

function updateSavedChecks(){
 const byId=new Map(cards.map(c=>[String(c.id),c]));
 grid.querySelectorAll('.card-picture').forEach(p=>{
  const card=byId.get(p.dataset.id),badge=p.closest('.freca-card')?.querySelector('.offline-saved-check');
  if(badge)badge.hidden=!card||!offline?.isSaved(card);
 });
}
let savedTimer;
function scheduleSavedCheck(){
 clearTimeout(savedTimer);
 savedTimer=setTimeout(async()=>{try{await offline?.reloadSaved();updateOfflineStatus();}catch(_){}},100);
}
grid.addEventListener('load',e=>{if(e.target.tagName==='IMG')scheduleSavedCheck();},true);
grid.addEventListener('error',async e=>{if(e.target.tagName==='IMG'&&e.target.src.includes('/__offline_image__?')){await offline?.forget(e.target.src);updateOfflineStatus();}},true);
$('#full-image').addEventListener('load',scheduleSavedCheck);
function updateOfflineStatus(s=offline?.stats()){
 if(!s)return;
 updateSavedChecks();
 $('#offline-save').textContent=s.busy?'保存中…':s.enabled?'オフライン保存を更新':'オフライン保存';
 $('#offline-clear').hidden=!s.enabled;
 $('#offline-clear').style.display=s.enabled?'':'none';
 $('#offline-status').textContent=(s.enabled||s.busy?s.count+' / '+s.total+'枚　':'')+(s.info||'')+(!navigator.onLine?'　オフライン':'');
}
// Sort only the public list by the original registration date. Unknown dates
// stay at the end in source order; edits never change registration order.
function newestRegisteredCards(rows,alreadyNewestFirst=false){
 // Prefer registration time; legacy GAS rows may only expose an update time.
 return rows.map((card,index)=>{
  const created=Date.parse(card.created_at||'');
  const updated=Date.parse(card.updated_at||'');
  return {card,index,time:Number.isFinite(created)?created:Number.isFinite(updated)?updated:-Infinity};
 }).sort((a,b)=>a.time===b.time?(alreadyNewestFirst?a.index-b.index:b.index-a.index):b.time-a.time).map(entry=>entry.card);
}
function normalizePublicCards(rows,alreadyNewestFirst=false){return newestRegisteredCards(rows.filter(x=>x&&typeof x.code==='string'&&x.visible!==false&&x.hidden!==true),alreadyNewestFirst);}
function applyData(d,alreadyNewestFirst=false){
 const next=normalizePublicCards(Array.isArray(d.cards)?d.cards:[],alreadyNewestFirst);
 const changed=JSON.stringify(cards)!==JSON.stringify(next);
 cards=next;
 if(d.colors&&typeof d.colors==='object'){
  const fresh={...S.DEFAULT_COLORS,...d.colors};
  if(JSON.stringify(colors)!==JSON.stringify(fresh)){colors=fresh;navActions.updateColors(colors);}
 }
 lastCardsUpdated=d.lastCardsUpdated||'';
 $('#update').textContent=dateUpdate();if(changed||!grid.children.length)render();
}
async function refreshOnline(){
 if(onlineLoad||!navigator.onLine)return false;
 onlineLoad=true;lastRefresh=Date.now();
 try{
  let timer;const d=await Promise.race([api('public'),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('通信タイムアウト')),8000);})]).finally(()=>clearTimeout(timer));
  if(!Array.isArray(d.cards))throw Error('公開データを確認できません');
  const next=normalizePublicCards(d.cards);
  freshData={cards:next,colors:{...S.DEFAULT_COLORS,...(d.colors||colors)},lastCardsUpdated:d.lastCardsUpdated||''};
  if(offline?.stats().enabled)await offline.sync(freshData,updateOfflineStatus);
  applyData(d);updateOfflineStatus();
  return true;
 }catch(e){console.warn(e);return false;}finally{onlineLoad=false;}
}
$('#offline-save').onclick=async e=>{
 e.preventDefault();if(!offline){toast('オフライン保存を利用できません');return;}
 if(offline.stats().busy)return;
 if(!navigator.onLine){toast('通信できる場所で保存してください');return;}
 if(onlineLoad){toast('一覧を更新中です');return;}
 if(!await refreshOnline()||!freshData){toast('公開データの取得に失敗しました');return;}
 await offline.sync(freshData,updateOfflineStatus,true);updateOfflineStatus();if(offline.stats().enabled)render();
 // Newly saved images are selected on subsequent rendering or opening the viewer.
};
$('#offline-clear').onclick=async e=>{
 e.preventDefault();if(offline?.stats().busy)return;
 if(!confirm('端末に保存したフレカを削除しますか？'))return;
 await offline.clear();updateOfflineStatus();render();
};
window.addEventListener('offline',()=>{updateOfflineStatus();render();});
window.addEventListener('online',()=>{updateOfflineStatus();void refreshOnline();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&navigator.onLine&&offline?.stats().enabled&&Date.now()-lastRefresh>60000)void refreshOnline();});
let cached=null;
if(offline){
 void offline.register().catch(()=>{});
 cached=await offline.read();updateOfflineStatus();
 navigator.serviceWorker?.addEventListener('controllerchange',()=>{if(offline.stats().enabled)render();});
 if(cached)applyData(cached,true);
}
const ok=await refreshOnline();
if(!ok&&!cached){
 loadTrigger.hidden=true;$('#grid').innerHTML='<div class="placeholder-panel">読み込みに失敗しました。通信できる場所で再読み込みしてください。</div>';
}
})();
