import {assetUrl} from '../../shared/asset-url.js';
import {decks,names,period} from '../data/exhibits.js';
export {decks,names};
export function makeDeck(key,onFrame=()=>{}){
 let page=0,playing=false,timer=null,generation=0;const images=new Map();
 function load(index){if(!images.has(index)){const image=new Image();image.src=assetUrl('prepared-slides/')+key+'/'+String(index+1).padStart(2,'0')+'.png';images.set(index,image.decode().then(()=>image).catch(e=>{images.delete(index);throw e;}));}return images.get(index);}
 async function show(index){const token=++generation;const image=await load(index);if(token!==generation)return;onFrame(image,index);if(playing)load((index+1)%decks[key].length).catch(()=>{});}
 function schedule(){clearTimeout(timer);if(playing)timer=setTimeout(()=>{page=(page+1)%decks[key].length;show(page).catch(console.error);schedule();},key==='honors'?(page%2?3200:1200):period);}
 const api={key,count:decks[key].length,get page(){return page},get playing(){return playing},async setPage(n){page=(n+decks[key].length)%decks[key].length;await show(page);schedule();},reset(){playing=false;clearTimeout(timer);page=0;show(0).catch(console.error);},pause(){playing=false;clearTimeout(timer)},play(){playing=true;schedule()},ready:null};api.ready=show(0);api.ready.catch(console.error);return api;
}
