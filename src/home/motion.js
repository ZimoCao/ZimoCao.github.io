import {assetUrl} from '../shared/asset-url.js';
import {installCharacterWaves} from './character-waves.js';
import './motion.css';

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const hero=document.querySelector('.hero');
installCharacterWaves(hero);
const link=hero.querySelector('.hero-link');
const door=document.createElement('a');
door.href=link.href;
door.className='doorway';
door.tabIndex=-1;
door.setAttribute('aria-hidden','true');
door.innerHTML='<span>↗</span>';
if(!hero.classList.contains('silver-sea'))hero.append(door);

let moving=false;
function enter(event){
  if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||reduced.matches)return;
  event.preventDefault();
  if(moving)return;
  moving=true;
  const clip=document.createElement('video');
  clip.muted=true;
  clip.playsInline=true;
  clip.className='approach';
  clip.setAttribute('aria-hidden','true');
  const prefix=matchMedia('(max-width:700px)').matches?'carve-mobile':'carve';
  clip.src=assetUrl('gallery/'+prefix+'-enter.mp4');
  const url=new URL(link.href);
  url.searchParams.set('arrival','entry');
  hero.append(clip);
  const controller=new AbortController();
  const signal=controller.signal;
  let timer=setTimeout(navigate,3200);
  function navigate(){
    if(!moving)return;
    clearTimeout(timer);
    controller.abort();
    location.assign(url);
  }
  window.addEventListener('pagehide',()=>{
    clearTimeout(timer);
    controller.abort();
    clip.remove();
    hero.classList.remove('entering');
    moving=false;
  },{once:true});
  window.addEventListener('keydown',e=>{if(e.key==='Escape')navigate();},{signal});
  clip.onended=navigate;
  clip.onerror=navigate;
  clip.play().then(()=>{
    hero.classList.add('entering');
    const poster=new Image();
    poster.src=assetUrl('gallery/'+prefix+'-inside.webp');
  },navigate);
}
link.addEventListener('click',enter);
door.addEventListener('click',enter);

if(!reduced.matches){
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      observer.unobserve(entry.target);
      entry.target.classList.add('arrived');
    }
  },{rootMargin:'0px 0px -4% 0px'});
  for(const section of document.querySelectorAll('main section,.site-footer,.research-figure,.project-media,.caobalong-showcase,.campus-media')){
    section.classList.add('arriving');
    observer.observe(section);
  }
}
