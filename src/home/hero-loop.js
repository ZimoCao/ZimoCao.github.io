import {assetUrl} from '../shared/asset-url.js';

const hero=document.querySelector('.hero');
const loop=hero.querySelector('.hero-loop');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const phone=matchMedia('(max-width: 700px)');
const source=part=>assetUrl('gallery/carve'+(phone.matches?'-mobile':'')+'-'+part+'.mp4');
let visible=true;
let opening=hero.classList.contains('sculpting');

function playSea(){
  if(opening||reduced.matches||document.hidden||!visible){
    loop.pause();
    if(reduced.matches)loop.classList.remove('is-ready');
    return;
  }
  if(loop.src!==source('loop')){
    loop.classList.remove('is-ready');
    loop.src=source('loop');
  }
  loop.play().catch(()=>{});
}
loop.addEventListener('playing',()=>loop.classList.add('is-ready'));
loop.addEventListener('error',()=>loop.classList.remove('is-ready'));

function sculpt(){
  const intro=document.createElement('video');
  intro.muted=true;
  intro.playsInline=true;
  intro.className='carving';
  const layer=hero.querySelector('.hero-visual');
  layer.append(intro);
  let raf;
  const controller=new AbortController();
  const signal=controller.signal;
  const timeout=setTimeout(finish,6000);
  function finish(){
    if(!opening)return;
    opening=false;
    clearTimeout(timeout);
    controller.abort();
    cancelAnimationFrame(raf);
    hero.classList.remove('sculpting','reveal');
    intro.pause();
    intro.remove();
    playSea();
  }
  function tick(){
    if(!opening)return;
    const f=intro.duration?Math.min(1,intro.currentTime/intro.duration):0;
    if(f>.74&&!loop.getAttribute('src')){
      loop.preload='auto';
      loop.src=source('loop');
    }
    if(f>.79)hero.classList.add('reveal');
    raf=requestAnimationFrame(tick);
  }
  window.addEventListener('pagehide',finish,{signal});
  window.addEventListener('keydown',e=>{if(e.key==='Escape')finish();},{signal});
  hero.addEventListener('click',finish,{signal});
  for(const query of [phone,reduced])query.addEventListener('change',finish,{signal});
  intro.addEventListener('ended',finish,{signal});
  intro.addEventListener('error',finish,{signal});
  intro.src=source('intro');
  intro.play().then(tick,finish);
}
if(opening)sculpt();
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  playSea();
}).observe(hero);
document.addEventListener('visibilitychange',playSea);
window.addEventListener('pageshow',playSea);
phone.addEventListener('change',playSea);
reduced.addEventListener('change',playSea);
