// Adapted from Rice-dog/code-codex, MIT. See vendor/shallow-ocean/LICENSE.
const host=document.createElement('div');host.className='ocean-background';host.setAttribute('aria-hidden','true');document.body.prepend(host);
// One continuous lens: the displacement follows the full rounded perimeter.
import { createLiquidGlass } from '../../../vendor/liquid-glass/liquid-glass.js';
const glassSurface=document.createElement('div');
glassSurface.className='portfolio-glass';glassSurface.setAttribute('aria-hidden','true');
document.body.append(glassSurface);
host.style.filter='none';host.style.background='#aaa';
const glassMedia=matchMedia('(min-width:1184px)');
let glassController;
function syncGlass(){
 if(glassMedia.matches){
  if(!glassController)glassController=createLiquidGlass(glassSurface,{scale:46,band:.85,blur:0,sat:1.08,aberration:0,lens:1});
 }else{glassController?.destroy();glassController=null;}
}
syncGlass();glassMedia.addEventListener('change',syncGlass);
addEventListener('pagehide',()=>glassController?.destroy(),{once:true});

let scene=null,loading=false,module=null;
function gutters(){return Math.max(0,(innerWidth-(document.querySelector('.layout')?.getBoundingClientRect().width||1120))/2);}
async function sync(){
 const gap=gutters()+2;host.hidden=gap<32;
 host.style.clipPath='none';
 if(host.hidden){scene?.setPaused(true);return;}
 if(scene){scene.setPaused(false);return;}
 if(loading)return;loading=true;
 try{
  module ||= await import('../../../vendor/shallow-ocean/scene.js');
  const canvas=document.createElement('canvas');
  scene=module.createScene(host,canvas,{introEnabled:0,eventsEnabled:0,performanceMode:1,silverCount:32,reefCount:6,clownCount:2,sharkCount:0,turtleCount:2,fishSpeed:.55,caustics:1.15,surfaceReflection:.2,sunGlint:.65,coralDensity:.45,grassDensity:.4},error=>{console.warn('Ocean background unavailable:',error);host.hidden=true;},()=>{});
  await scene.ready;host.dataset.ready='true';document.dispatchEvent(new CustomEvent('shore-ocean-ready',{detail:scene.api}));
 }catch(error){host.hidden=true;console.warn('Ocean background:',error);}finally{loading=false;}
}
let resizeFrame;addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(sync);});
addEventListener('pagehide',()=>scene?.dispose(),{once:true});
if('requestIdleCallback' in window)requestIdleCallback(sync,{timeout:1500});else setTimeout(sync,300);
