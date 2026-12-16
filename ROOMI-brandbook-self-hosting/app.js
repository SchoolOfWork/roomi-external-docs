'use strict';
const $ = (s,p=document) => p.querySelector(s);
const $$ = (s,p=document) => [...p.querySelectorAll(s)];
const toast = $('.toast');
let toastTimer;
function notify(s){
 toast.textContent=s;toast.classList.add('show');
 clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>toast.classList.remove('show'),2000);
}
function getCode(hex,p){return p===100?hex:hex+Math.round(p*255/100).toString(16).padStart(2,'0').toUpperCase()}
function labelColor(hex,p){
 if(hex.toUpperCase()==='#FF5E00'&&p===100)return 'var(--linen)';
 const a=p/100, rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)*a+238*(1-a));
 const lum=rgb.reduce((s,v,i)=>s+[.2126,.7152,.0722][i]*(v/255<=.04045?v/255/12.92:((v/255+.055)/1.055)**2.4),0);
 return lum<.27?'var(--linen)':'var(--lead)';
}
$$('.color-card').forEach(card=>{
 const slider=$('input',card),paint=$('.paint',card),hexText=$('.hex',card),out=$('output',card),copy=$('button',card),base=card.dataset.color;
 const update=()=>{
  const p=Number(slider.value),code=getCode(base,p);
  paint.style.opacity=p/100;hexText.textContent=code;hexText.style.color=labelColor(base,p);
  out.value=p+'%';out.textContent=p+'%';slider.setAttribute('aria-valuetext',p+'%');
  copy.dataset.copy=code;copy.textContent='Copy '+code;
 };
 slider.addEventListener('input',update);update();
});
async function copyText(value){
 try{await navigator.clipboard.writeText(value);return true;}
 catch{
  const area=document.createElement('textarea');area.value=value;area.style.position='fixed';area.style.opacity='0';document.body.appendChild(area);area.select();
  let success=false;try{success=document.execCommand('copy')}catch{}area.remove();return success;
 }
}
$$('button[data-copy]').forEach(btn=>btn.addEventListener('click',async()=>{
 const v=btn.dataset.copy;
 const success=await copyText(v);
 notify(success?'Copied to clipboard.':'Copy failed. Please try again.');
}));
const header=$('.site-header');const nav=$$('nav a');const sections=nav.map(a=>$(a.getAttribute('href')));
function activeSection(){
 const threshold=header.getBoundingClientRect().height+64;let active=-1;
 sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<=threshold)active=i});
 if(window.scrollY+innerHeight>=document.documentElement.scrollHeight-4)active=sections.length-1;
 nav.forEach((a,i)=>{a.classList.toggle('active',i===active);if(i===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
}
let pending=false;
function onScroll(){if(!pending){pending=true;requestAnimationFrame(()=>{activeSection();pending=false})}}
window.addEventListener('scroll',onScroll,{passive:true});
function setHeader(){document.documentElement.style.setProperty('--header-height',header.offsetHeight+'px');activeSection();}
window.addEventListener('resize',setHeader);
new ResizeObserver(setHeader).observe(header);
setHeader();

// Download the current repository SVG; retain the mirrored asset as an offline fallback.
function saveSvgFile(url, filename){
 const link=document.createElement('a');
 link.href=url;link.download=filename;document.body.appendChild(link);
 link.click();link.remove();
}
$$('a[data-github-download]').forEach(link=>link.addEventListener('click',async event=>{
 if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 if(link.dataset.downloading)return;
 link.dataset.downloading='true';
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),8000);
 try{
  let svg;
  for(const url of [link.href,link.dataset.githubPrevious].filter(Boolean)){
   try{
    const response=await fetch(url,{signal:controller.signal,credentials:'omit',cache:'no-cache'});
    if(!response.ok)continue;
    const candidate=await response.text();
    if(/<svg(?:\s|>)/i.test(candidate)){svg=candidate;break;}
   }catch{/* try the previous repository filename if available */}
  }
  if(!svg)throw new Error('GitHub file unavailable');
  const objectUrl=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
  saveSvgFile(objectUrl,link.download);
  setTimeout(()=>URL.revokeObjectURL(objectUrl),30000);
 }catch{
  saveSvgFile(link.dataset.localFallback,link.download);
 }finally{
  clearTimeout(timer);delete link.dataset.downloading;
 }
}));
