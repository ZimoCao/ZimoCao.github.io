import {assetUrl} from '../shared/asset-url.js';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('.campus-media').forEach(gallery => {
 const track = gallery.querySelector('.photo-track');
 const photos = [...track.querySelectorAll('img')];
 if(!photos.length) return;
 track.querySelector('.photo-empty')?.remove();
 gallery.classList.add('photo-ready');
 let index=0;
 photos.forEach((photo,i)=>{photo.loading='lazy';photo.alt ||= `${gallery.getAttribute('aria-label')} ${i+1}`;photo.classList.toggle('is-active',i===0);photo.setAttribute('aria-hidden',String(i!==0));});
 const controls=gallery.querySelector('.photo-controls');
 controls.replaceChildren();
 if(photos.length<2){controls.hidden=true;return;}
 controls.hidden=false;controls.setAttribute('role','group');controls.setAttribute('aria-label','选择照片');
 const dots=photos.map((photo,i)=>{
  const button=document.createElement('button');button.type='button';button.className='photo-dot';
  button.setAttribute('aria-label',`第 ${i+1} 张：${photo.alt}`);
  button.onclick=()=>go(i);
  button.onkeydown=event=>{
   let target;
   if(event.key==='ArrowRight') target=(index+1)%photos.length;
   else if(event.key==='ArrowLeft') target=(index+photos.length-1)%photos.length;
   else if(event.key==='Home') target=0;
   else if(event.key==='End') target=photos.length-1;
   else return;
   event.preventDefault();go(target);dots[target].focus();
  };
  controls.append(button);return button;
 });
 function go(next){
  index=(next+photos.length)%photos.length;
  photos.forEach((photo,i)=>{photo.classList.toggle('is-active',i===index);photo.setAttribute('aria-hidden',String(i!==index));});
  dots.forEach((dot,i)=>dot.setAttribute('aria-pressed',String(i===index)));
 }
 let touchX;
 track.addEventListener('touchstart',event=>{touchX=event.changedTouches[0].clientX;},{passive:true});
 track.addEventListener('touchend',event=>{const dx=event.changedTouches[0].clientX-touchX;if(Math.abs(dx)>40)go(index+(dx<0?1:-1));},{passive:true});
 go(0);
});
import './research/procap-lab.js';
import './projects/caobalong-showcase.js';

const moomitVideo = document.querySelector('.moomit-media video');
if(moomitVideo){
 moomitVideo.addEventListener('error',()=>{
  const link=document.createElement('a');link.href=assetUrl('exhibit-media/moomit/demo.mp4');link.setAttribute('aria-label','打开 Moomit 演示视频');
  const image=document.createElement('img');image.src=assetUrl('exhibit-media/moomit/demo-poster.jpg');image.alt='Moomit 任务进度界面，点击打开演示视频';link.append(image);moomitVideo.replaceWith(link);
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)moomitVideo.pause();});
}

import {attachQuietVideo} from '../shared/media/quiet-video.js';
if(moomitVideo){const controls=document.createElement('div');controls.className='quiet-video-controls';moomitVideo.parentElement.after(controls);attachQuietVideo(moomitVideo,controls);}

// Keep the current section visible in the sidebar without changing link layout.
const sectionLinks=[...document.querySelectorAll('.sidebar nav a[href^="#"]')];
const linkedSections=sectionLinks.map(link=>document.getElementById(link.hash.slice(1)));
let sectionFrame=0;
function updateCurrentSection(){
 sectionFrame=0;
 const line=Math.min(180,innerHeight*.25);
 let current=0;
 linkedSections.forEach((section,i)=>{if(section&&section.getBoundingClientRect().top<=line)current=i;});
 const panel=document.querySelector('.layout>main');
 const contained=matchMedia('(min-width:1184px)').matches;
 const atEnd=contained ? panel.scrollTop>0&&panel.scrollTop+panel.clientHeight>=panel.scrollHeight-4 : scrollY>0&&innerHeight+scrollY>=document.documentElement.scrollHeight-4;
 if(atEnd)current=sectionLinks.length-1;
 sectionLinks.forEach((link,i)=>{if(i===current)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});
}
function scheduleSection(){if(!sectionFrame)sectionFrame=requestAnimationFrame(updateCurrentSection);}
addEventListener('scroll',scheduleSection,{passive:true,capture:true});
addEventListener('resize',scheduleSection);
addEventListener('load',scheduleSection);
updateCurrentSection();

import './effects/ocean-background.js';

import './effects/shore-visitors.js';

import '../shared/i18n/language.js';

import './styles/section-cards.css';

import './effects/paper-texture.js';

import './layout/sidebar.js';
