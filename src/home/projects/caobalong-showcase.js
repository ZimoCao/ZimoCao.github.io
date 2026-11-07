import {assetUrl} from '../../shared/asset-url.js';
import {attachQuietVideo} from '../../shared/media/quiet-video.js';
const root = document.querySelector('.caobalong-showcase');
if(root){
 const chapters=[
  {title:'舞龙交互',time:14},
  {title:'舞龙动作打分',time:68.8462},
  {title:'寻龙地图',time:121.115},
  {title:'智能问答',time:142.731}
 ];
 const entries=[...chapters.map((item,i)=>({...item,poster:`module-${i}.jpg`,gif:`module-${i}.gif`})),
  {title:'机器人及人工智能大赛 · 三等奖',poster:'award-robot.jpg'},
  {title:'计算机设计大赛 · 二等奖',poster:'award-0.jpg'},
  {title:'含弘杯 · 银奖',poster:'award-1.jpg'}];
 const base=assetUrl('caobalong/');
 const stage=root.querySelector('.caobalong-stage');
 const title=root.querySelector('.caobalong-title');
 const dots=root.querySelector('.caobalong-dots');
 const media=document.createElement('div');media.className='caobalong-media-layer';stage.append(media,dots);
 const playerControls=document.createElement('div');stage.after(playerControls);playerControls.className='quiet-video-controls';
 let current=0,failed=false,pendingSeek=null,advanceTimer;
 let visible=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function scheduleAdvance(delay=5500){
  clearTimeout(advanceTimer);
  if(reduced.matches)return;
  advanceTimer=setTimeout(()=>{
   if(document.hidden||!visible||dialog.open||root.matches(':hover')||root.contains(document.activeElement)){scheduleAdvance(1000);return;}
   show(current+1);
  },delay);
 }
 const video=document.createElement('video');
 video.controls=false;video.playsInline=true;video.preload='none';video.poster=base+'module-0.jpg';video.src=base+'project-showcase.mp4';video.setAttribute('aria-label','绘影草把龙四大模块演示视频');
 const dialog=document.createElement('dialog');dialog.className='media-dialog';
 const close=document.createElement('button');close.type='button';close.textContent='关闭 ×';
 const full=document.createElement('img');dialog.append(close,full);document.body.append(dialog);close.onclick=()=>dialog.close();
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
 function still(item,src){
  const button=document.createElement('button');button.type='button';button.className='caobalong-enlarge';button.setAttribute('aria-label','放大查看：'+item.title);
  const img=document.createElement('img');img.src=base+src;img.alt=item.title;img.loading='lazy';
  img.onerror=()=>{button.replaceChildren(document.createTextNode('图片加载失败'));button.disabled=true;};
  button.append(img);button.onclick=()=>{full.src=img.src;full.alt=item.title;dialog.showModal();};return button;
 }
 function update(){title.textContent=entries[current].title;[...dots.children].forEach((button,i)=>button.setAttribute('aria-pressed',String(i===current)));}
 function gif(){video.pause();if(current>=4)return;const item=entries[current];media.replaceChildren(still(item,matchMedia('(prefers-reduced-motion: reduce)').matches?item.poster:item.gif));}
 function seekAndPlay(){
  if(!pendingSeek)return;
  const request=pendingSeek;pendingSeek=null;
  video.currentTime=request.time;
  if(request.play)video.play().catch(()=>{});
 }
 video.addEventListener('loadedmetadata',seekAndPlay);
 video.addEventListener('error',()=>{failed=true;pendingSeek=null;gif();scheduleAdvance(7000);});
 video.addEventListener('timeupdate',()=>{
  if(current>=4||pendingSeek||video.seeking)return;
  let chapter=0;chapters.forEach((item,i)=>{if(video.currentTime>=item.time)chapter=i;});
  if(chapter!==current){current=chapter;update();}
 });
 function show(index,play=true){
  clearTimeout(advanceTimer);video.pause();pendingSeek=null;current=(index+entries.length)%entries.length;const item=entries[current];
  update();media.replaceChildren();playerControls.hidden=true;
  if(current>=4){media.append(still(item,item.poster));scheduleAdvance();return;}
  if(failed){gif();scheduleAdvance(7000);return;}
  video.poster=base+item.poster;media.append(video);
  pendingSeek={time:item.time,play};
  if(video.readyState>=1)seekAndPlay();else if(play)video.load();
 }
 entries.forEach((item,i)=>{const button=document.createElement('button');button.type='button';button.setAttribute('aria-label',item.title+(i<4?`，跳转到 ${Math.floor(item.time/60)} 分 ${Math.floor(item.time%60)} 秒`:''));button.title=item.title;button.onclick=()=>show(i);dots.append(button);});

 document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause();});
 attachQuietVideo(video,playerControls);
 // Finish the four-module video, then cycle through all three certificates.
 video.loop=false;
 video.addEventListener('ended',()=>{
  if(video.closest('dialog[open]')){video.currentTime=chapters[0].time;video.play().catch(()=>{});return;}
  show(4);
 });
 const showcaseObserver=new IntersectionObserver(items=>{
  visible=items[0].isIntersecting;
  if(visible&&!document.hidden&&current<4&&!failed&&video.isConnected)video.play().catch(()=>{});
 },{threshold:.15});showcaseObserver.observe(root);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&visible&&current<4&&!failed&&video.isConnected)video.play().catch(()=>{});});
 reduced.addEventListener('change',()=>{if(reduced.matches)clearTimeout(advanceTimer);else if(current>=4||failed)scheduleAdvance();});
 addEventListener('pagehide',()=>{clearTimeout(advanceTimer);showcaseObserver.disconnect()},{once:true});
 show(0,true);
}
