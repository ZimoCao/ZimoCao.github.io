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
// A history-cache return reuses this module; recreate the lens on pageshow.
addEventListener('pagehide',()=>{glassController?.destroy();glassController=null;});

let scene=null,loading=false,module=null;
function settings(){
 const compact=!glassMedia.matches;
 return {introEnabled:0,eventsEnabled:0,performanceMode:1,silverCount:compact?16:32,reefCount:compact?3:6,clownCount:compact?1:2,sharkCount:0,turtleCount:compact?1:2,fishSpeed:.55,caustics:1.15,surfaceReflection:.2,sunGlint:.65,coralDensity:compact ? .3 : .45,grassDensity:compact ? .2 : .4};
}
async function sync(){
 host.hidden=false;
 host.style.clipPath='none';
 if(scene){scene.setParameters(settings());scene.setPaused(false);return;}
 if(loading)return;loading=true;
 try{
  module ||= await import('../../../vendor/shallow-ocean/scene.js');
  const canvas=document.createElement('canvas');
  scene=module.createScene(host,canvas,settings(),error=>{console.warn('Ocean background unavailable:',error);host.hidden=true;},()=>{});
  await scene.ready;host.dataset.ready='true';document.dispatchEvent(new CustomEvent('shore-ocean-ready',{detail:scene.api}));
 }catch(error){host.hidden=true;console.warn('Ocean background:',error);}finally{loading=false;}
}
let resizeFrame;addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(sync);});
// Cached pages keep their WebGL resources. Disposing them here leaves a blank
// background when Back restores the document without rerunning its modules.
addEventListener('pagehide',event=>{
 if(event.persisted)scene?.setPaused(true);
 else scene?.dispose();
});
addEventListener('pageshow',event=>{
 if(!event.persisted)return;
 syncGlass();
 if(scene?.disposed){scene=null;delete host.dataset.ready;}
 sync();
});
if('requestIdleCallback' in window)requestIdleCallback(sync,{timeout:1500});else setTimeout(sync,300);
