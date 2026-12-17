import './procap-lab.css';
const lab = document.querySelector('.motivation');
if (lab) {
 const disclosure = lab.closest('.motivation-disclosure');
 const toggle = document.querySelector('.motivation-toggle');
 const label = toggle.querySelector('.toggle-label');
 function expand(open) {
   disclosure.hidden = !open;
   toggle.setAttribute('aria-expanded', String(open));
   label.textContent = open ? '收起互动演示' : '展开互动演示';
 }
 toggle.onclick=()=>expand(disclosure.hidden);
 lab.querySelector('.motivation-collapse').onclick=()=>{expand(false);toggle.focus();};
 const image = lab.querySelector('.motivation-image');
 const question = lab.querySelector('.motivation-question');
 const result = lab.querySelector('.motivation-result');
 const takeaway=lab.querySelector('.motivation-takeaway');
 const resetButton=lab.querySelector('.motivation-reset');
 const tabs = [...lab.querySelectorAll('[data-mode]')];
 const captions = [...lab.querySelectorAll('.motivation-caption')];
 let pinned = null;
 function focus(name) {image.dataset.focus = name || 'none';captions.forEach(card => {card.classList.toggle('is-lit',card.dataset.focus === name);card.setAttribute('aria-pressed',String(card.dataset.focus === pinned));});}
 function mode(name) {
  pinned = null;
  takeaway.hidden=false;
  takeaway.textContent=name==='target'?'ProCap 的目标：同时理解物理环境与数字投影，并分别描述。':'同一张图，需要区分真实物体与投影的数字内容。';
  tabs.forEach(tab => {const active=tab.dataset.mode === name;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;});
  lab.querySelector('#motivation-baseline').hidden = name !== 'baseline';
  lab.querySelector('#motivation-target').hidden = name !== 'target';
  focus(name === 'baseline' ? 'projection' : 'none');
 }
 lab.querySelectorAll('[data-answer]').forEach(button => button.onclick = () => {
  question.hidden = true;result.hidden = false;resetButton.hidden=false;
  mode('baseline');tabs[0].focus();
 });
 tabs.forEach((tab,i) => {
  tab.onclick = () => mode(tab.dataset.mode);
  tab.onkeydown = event => {
   let index;
   if(event.key==='ArrowRight'||event.key==='ArrowLeft') index=1-i;
   else if(event.key==='Home') index=0;
   else if(event.key==='End') index=tabs.length-1;
   else return;
   event.preventDefault();mode(tabs[index].dataset.mode);tabs[index].focus();
  };
 });
 captions.forEach(card => {
  card.onpointerenter = event => {if(event.pointerType==='mouse')focus(card.dataset.focus);};
  card.onpointerleave = () => focus(pinned);
  card.onfocus = () => focus(card.dataset.focus);
  card.onblur = () => focus(pinned);
  card.onclick = () => {pinned=pinned===card.dataset.focus?null:card.dataset.focus;focus(pinned);};
 });
 lab.querySelector('.motivation-reset').onclick = () => {
  question.hidden=false;result.hidden=true;resetButton.hidden=true;takeaway.hidden=true;pinned=null;focus(null);lab.querySelector('[data-answer]').focus();
 };
}
