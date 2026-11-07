export function attachQuietVideo(video,container){
 container.hidden=true;
 video.controls=false;video.muted=true;video.autoplay=true;video.loop=true;video.playsInline=true;
 const dialog=document.createElement('dialog');dialog.className='video-lightbox';
 const close=document.createElement('button');close.type='button';close.className='video-lightbox-close';close.textContent='关闭 ×';close.setAttribute('aria-label','关闭放大视频');
 dialog.append(close);document.body.append(dialog);
 let marker=null,resume=false;
 function open(){
  if(dialog.open||!video.parentNode)return;
  resume=!video.paused;
  marker=document.createComment('video return position');
  video.before(marker);
  // Move the already loaded player instead of starting a second download.
  dialog.append(video);video.controls=true;
  dialog.showModal();
  if(resume)video.play().catch(()=>{});
 }
 close.onclick=()=>dialog.close();
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
 dialog.addEventListener('close',()=>{
  video.controls=false;video.muted=true;
  if(marker?.parentNode){marker.replaceWith(video);marker=null;}
  if(resume&&!document.hidden)video.play().catch(()=>{});
 });
 video.addEventListener('dblclick',open);
 video.tabIndex=0;video.setAttribute('aria-label',(video.getAttribute('aria-label')||'视频演示')+'，双击或按回车放大');
 video.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();open();}});
 const observer=new IntersectionObserver(entries=>{
  if(dialog.open)return;
  if(entries[0].isIntersecting&&!document.hidden)video.play().catch(()=>{});else video.pause();
 },{threshold:.15});observer.observe(video);
 video.play().catch(()=>{});
}
