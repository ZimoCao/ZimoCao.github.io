// Keep native options as the single source of labels, values and selection.
export function makePicker(select){
  const root=select.parentElement;
  const label=select.getAttribute('aria-label');
  const trigger=document.createElement('button');
  const menu=document.createElement('div');
  trigger.className='picker-toggle';
  trigger.setAttribute('aria-haspopup','menu');
  trigger.setAttribute('aria-expanded','false');
  menu.className='picker-panel';
  menu.setAttribute('role','menu');
  menu.setAttribute('aria-label',label);
  menu.id=root.id+'-panel';
  menu.hidden=true;
  trigger.setAttribute('aria-controls',menu.id);
  select.hidden=true;
  root.append(trigger);
  document.body.append(menu);
  const items=Array.from(select.options,(option,index)=>{
    const item=document.createElement('button');
    item.textContent=option.text;
    item.setAttribute('role','menuitemradio');
    item.tabIndex=-1;
    item.onclick=()=>{
      close(true);
      select.selectedIndex=index;
      select.dispatchEvent(new Event('change',{bubbles:true}));
      sync();
    };
    menu.append(item);
    return item;
  });
  function sync(){
    trigger.textContent=select.selectedOptions[0].text;
    trigger.setAttribute('aria-label',label+'，'+trigger.textContent);
    items.forEach((item,i)=>item.setAttribute('aria-checked',i===select.selectedIndex));
  }
  function close(focus=false){
    menu.hidden=true;
    trigger.setAttribute('aria-expanded','false');
    if(focus)trigger.focus({preventScroll:true});
  }
  function open(){
    sync();
    menu.hidden=false;
    trigger.setAttribute('aria-expanded','true');
    const rect=trigger.getBoundingClientRect();
    menu.style.left=Math.max(10,Math.min(innerWidth-10-menu.offsetWidth,rect.left+rect.width/2-menu.offsetWidth/2))+'px';
    menu.style.bottom=innerHeight-rect.top+16+'px';
    items[select.selectedIndex].focus({preventScroll:true});
  }
  trigger.onclick=()=>menu.hidden?open():close();
  trigger.onkeydown=e=>{
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();open();}
  };
  menu.onkeydown=e=>{
    e.stopPropagation();
    if(e.key==='Escape'||e.key==='Tab'){close(true);return;}
    const i=items.indexOf(document.activeElement);
    const next={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:items.length-1}[e.key];
    if(next!==undefined){e.preventDefault();items[(next+items.length)%items.length].focus();}
  };
  document.addEventListener('pointerdown',e=>{
    if(!menu.hidden&&!menu.contains(e.target)&&!root.contains(e.target))close();
  });
  window.addEventListener('resize',()=>close());
  select.addEventListener('change',sync);
  sync();
  return sync;
}
