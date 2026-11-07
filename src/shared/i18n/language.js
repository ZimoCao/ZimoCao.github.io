import translations from './translations.json';
const toggle=document.querySelector('#language-toggle');
let language='zh';try{language=localStorage.getItem('portfolio-language')==='en'?'en':'zh';}catch{}
const originals=new WeakMap();
const attributes=new WeakMap();
function translate(root){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(node){return node.parentElement?.closest('script,style,canvas,svg,#language-toggle')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT;}});
 const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
 for(const node of nodes){
  const record=originals.get(node);let source;
  if(record&&(node.nodeValue===record.zh||node.nodeValue===record.en))source=record.zh;else source=node.nodeValue;
  const key=source.trim();const en=translations[key];if(!en)continue;
  const translated=source.replace(key,en);originals.set(node,{zh:source,en:translated});node.nodeValue=language==='en'?translated:source;
 }
 root.querySelectorAll('[aria-label],[alt],[title]').forEach(el=>{
  if(el===toggle)return;
  let record=attributes.get(el)||{};
  for(const attr of ['aria-label','alt','title']){
   const value=el.getAttribute(attr);if(value===null)continue;
   const old=record[attr];const source=old&&(value===old.zh||value===old.en)?old.zh:value;
   if(!translations[source])continue;
   const en=translations[source];record[attr]={zh:source,en};el.setAttribute(attr,language==='en'?en:source);
  }
  attributes.set(el,record);
 });
}
let frame=0;
const observer=new MutationObserver(()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;apply();});});
function observe(){observer.observe(document.documentElement,{childList:true,subtree:true,characterData:true});}
function apply(){observer.disconnect();document.documentElement.lang=language==='en'?'en':'zh-CN';translate(document.documentElement);toggle.textContent=language==='en'?'中文 / EN':'EN / 中文';toggle.setAttribute('aria-label',language==='en'?'切换为中文':'Switch to English');observe();}
toggle.addEventListener('click',()=>{language=language==='en'?'zh':'en';try{localStorage.setItem('portfolio-language',language);}catch{}apply();});
apply();
