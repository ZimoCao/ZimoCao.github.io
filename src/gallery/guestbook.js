import {finishWall} from './wall-finish.js';
import * as T from 'three';
import './guestbook.css';

const configured = import.meta.env.VITE_WALL_URL?.trim();
const url = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(configured) ? configured : '';
const preview = !url && import.meta.env.DEV;
const previewKey='coast-gallery:public-preview:v1';
const colors=['#ffe297','#f9bfa6','#c4dbbc','#bcd9ea','#dbc9ef'];
const names=['杏黄','珊瑚','青绿','海蓝','丁香'];

export function createWall(scene,caseWood){
  const dialog=document.querySelector('#guestbook');
  const readOnly=!url&&!preview;
  if(readOnly)document.querySelector('#write').remove();
  const get=s=>dialog.querySelector(s);
  const form=get('form'),fields=form.elements,receipt=get('#receipt');
  const submit=get('[type=submit]');
  const owner=get('#wall-owner');
  let clientId='', session='', inbox=[], expiry, refreshing=false;
  function signOut(){
    clearTimeout(expiry);
    session='';inbox=[];renderCards();
  }
  const callback='https://zimocao.github.io/gallery.html';
  const params=new URLSearchParams(location.search);
  const returning=params.has('state')&&(params.has('code')||params.has('error'));
  if(returning)history.replaceState(null,'',location.pathname);
  let notes=[],color=0,busy=false,request=0;
  let reading=false,selectedId='';
  if(preview){
    try{
      const saved=JSON.parse(localStorage.getItem(previewKey)||'[]');
      notes=saved.filter(n=>n.public===true&&typeof n.text==='string'&&typeof n.author==='string');
    }catch{notes=[];}
  }
  // A raycast target only. The original gallery plaster remains visible.
  const board=new T.Mesh(new T.PlaneGeometry(4.78,3.26),
    new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
  board.position.set(2.05,5.69,-7.72);
  scene.add(board);
  const pinned=new Map([
    [4,{color:0,text:'请署名\n公开自选',detail:preview?'署名后选择空位，点击「贴到墙上」即可在本机查看。私密预览不会上墙。':'请署名后留言。选择公开后可自选位置，所有访客都能阅读。'}],
    [5,{color:3,text:'写张便签\n留在海边',detail:'写张便签，留在海边。你想把展馆里的哪一刻分享给下一位访客？'}]
  ]);
  const grid=get('#wall-grid'), cells=[];
  const visible=get('[value="wall"]');
  const privateOption=get('[value="private"]');
  if(preview)get('#private-label').textContent='私密预览（不上墙）';
  let slot=14;
  function updatePosition(){
    get('#placement').hidden=!visible.checked;
    get('#public-label').textContent=preview?'本机试贴':'公开贴到墙上';
    if(preview){
      submit.textContent=visible.checked?'贴到墙上':'预览私密留言';
      get('#privacy').textContent=visible.checked?'仅保存在此浏览器。':'本地预览不会保存私密内容。';
    }else{
      privateOption.closest('label').hidden=!clientId;
      privateOption.disabled=!clientId;
      submit.textContent=visible.checked?'贴到墙上':clientId?'私密发送':'提交';
      get('#privacy').textContent=visible.checked?'公开便签的内容和署名对所有访客可见。':
        clientId?'私密便签仅馆主可见，不会上墙。':'勾选公开后，所有访客都能看到内容和署名。';
    }
    get('#position-label').textContent=slot<0?(cells.every(cell=>cell.disabled)?'墙面已满。':'请选择空位。'):'点击或拖动选位 · '+cells[slot].ariaLabel;
    cells.forEach((cell,i)=>cell.setAttribute('aria-pressed',i===slot));
  }
  function select(i){
    if(!cells[i]||cells[i].disabled)return;
    slot=i;updatePosition();
  }
  for(let i=0;i<50;i++){
    const cell=document.createElement('button');
    cell.type='button';
    cell.ariaLabel='第 '+(1+Math.floor(i/10))+' 行，第 '+(1+i%10)+' 列';
    cell.onclick=()=>select(i);
    cells.push(cell);grid.append(cell);
  }
  function drag(e){
    const r=grid.getBoundingClientRect();
    const x=Math.floor((e.clientX-r.left)*10/r.width), y=Math.floor((e.clientY-r.top)*5/r.height);
    if(x>=0&&x<10)select(y*10+x);
  }
  grid.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    grid.setPointerCapture(e.pointerId);drag(e);
  };
  grid.onpointermove=e=>{if(grid.hasPointerCapture(e.pointerId))drag(e);};
  get('.wall-visibility').onchange=()=>{receipt.textContent='';updatePosition();};
  function texture(w,h,paint){
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    paint(canvas.getContext('2d'));
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    return map;
  }
  finishWall(board,caseWood);
  const paperGroup=new T.Group();
  board.add(paperGroup);
  // Soft contact shadow behind the curled lower edge, independent of the outdoor sun.
  const shadow=texture(256,256,c=>{
    for(let y=0;y<240;y+=2){
      const t=y/240;
      c.fillStyle='rgba(33,20,12,'+(.48-.24*t)+')';
      c.filter='blur('+(1+7*t*t)+'px)';
      c.fillRect(19+t*t*5,11+y*.91+t*t*10,218,3);
    }
  });
  const tapeMaterial=new T.MeshStandardMaterial({color:0xfff2d1,transparent:true,opacity:.63,roughness:.78,depthWrite:false});
  const shadowMaterial=new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,toneMapped:false});
  function sheet(i,note){
    const map=texture(512,512,c=>{
      c.fillStyle=colors[note.color];c.fillRect(0,0,512,512);
      // Fine paper fibers and the slightly darker adhesive stripe.
      let seed=123+i;
      const rand=()=>((seed=seed*16807%2147483647)/2147483647);
      for(let k=0;k<17000;k++){
        c.fillStyle=k%2?'#6429000b':'#ffffff20';
        c.fillRect(rand()*512,rand()*512,1+rand()*3,1);
      }
      c.fillStyle='#9a6d1010';c.fillRect(0,0,512,66);
      c.fillStyle='#171411';c.font='bold '+(note.detail?103:63)+'px "Microsoft YaHei",sans-serif';
      const chars=Array.from(note.detail?note.text:note.text.replace(/\s+/g,' '));
      for(let row=0;row<3&&chars.length;row++){
        let line='';
        while(chars.length && chars[0]!=='\n' && c.measureText(line+chars[0]).width<=443)line+=chars.shift();
        if(chars[0]==='\n')chars.shift();
        if(/^[，。？！、：；]/.test(chars[0])&&line.length>1){
          const units=Array.from(line);chars.unshift(units.pop());line=units.join('');
        }
        if(row===2&&chars.length)line=Array.from(line).slice(0,6).join('')+'…';
        if(note.detail){c.textAlign='center';c.fillText(line,256,225+row*128,443);}
        else c.fillText(line,35,150+row*81,443);
      }
      c.font='bold 47px "Microsoft YaHei",sans-serif';
      if(note.detail)return;
      const by=Array.from(note.author);
      c.fillText(by.slice(0,8).join('')+(by.length>8?'…':''),35,433,435);
    });
    const geo=new T.PlaneGeometry(.706,.70,16,20);
    const pos=geo.attributes.position;
    for(let j=0;j<pos.count;j++){
      const x=pos.getX(j)/.706+.5, t=.5-pos.getY(j)/.70;
      const corner=i%2?x:1-x;
      const curl=Math.pow(t,3)*(.046+.026*(i%3)+.108*corner**4);
      pos.setZ(j,.012+curl+.009*t*Math.sin(x*5+i));
      pos.setY(j,pos.getY(j)+.34*curl*t);
    }
    geo.computeVertexNormals();

    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.96}));
    mesh.userData.slot=i;
    mesh.castShadow=mesh.receiveShadow=true;
    const group=new T.Group();
    group.rotation.z=[.067,-.054,.025,-.089,.052][i%5];
    group.scale.set(1.49/3,1.39/3,.84/3);
    group.position.set((i%10-4.5)*.407,.72-Math.floor(i/10)*.44,0);
    const shade=new T.Mesh(new T.PlaneGeometry(.835,.846),shadowMaterial);
    shade.position.set(.012,-.04,.004);
    const tape=new T.Mesh(new T.PlaneGeometry(.24,.073,1,4),tapeMaterial);
    tape.position.set(-.008,.35,.014);
    tape.rotation.z=i%2?-.065:.04;
    tape.rotation.x=-.21;
    group.add(shade,mesh,tape);
    paperGroup.add(group);
  }
  function paint(roots){
    paperGroup.traverse(o=>{
      if(!o.isMesh)return;
      o.geometry.dispose();
      if(o.material!==shadowMaterial&&o.material!==tapeMaterial){
        o.material.map.dispose();o.material.dispose();
      }
    });
    paperGroup.clear();
    const occupied=new Map(pinned);
    for(const note of roots)if(!occupied.has(note.slot))occupied.set(note.slot,note);
    cells.forEach((cell,i)=>{
      const note=occupied.get(i);
      cell.disabled=!!note;
      cell.style.backgroundColor=note?colors[note.color]:'';
      if(note)sheet(i,note);
    });
    if((slot<0&&!dialog.open)||cells[slot]?.disabled)slot=cells.findIndex(cell=>!cell.disabled);
    updatePosition();
  }
  function resetComposer(){
    if(slot<0)slot=cells.findIndex(cell=>!cell.disabled);
    form.hidden=reading;
    fields.audience.value=preview?'wall':clientId?'private':'';
    updatePosition();
  }
  function render(){
    const roots=notes.filter(n=>!n.reply&&n.public===true);
    paint(roots);
    renderCards();
  }
  function renderCards(){
    const showingPrompt=!get('#pinned').hidden;
    owner.hidden=!clientId&&!session;
    owner.textContent=session?'退出管理':'馆主登录 · GitHub';
    const list=get('#notes');list.replaceChildren();
    if(!reading||showingPrompt)return;
    const roots=notes.filter(n=>!n.reply&&n.public===true&&(!selectedId||n.id===selectedId));
    if(!selectedId&&session)roots.unshift(...inbox);
    if(!roots.length)list.textContent=selectedId?'这张便签已移除。':'暂无留言。';
    for(const note of roots){
      const card=document.createElement('article');
      card.dataset.id=note.id;
      card.style.background=colors[note.color];
      const text=document.createElement('div');text.textContent=note.text;
      const author=document.createElement('small');author.textContent=(note.public?'':'仅馆主可见 · ')+note.author;
      card.append(text,author);
      if(session){
        const remove=document.createElement('button');
        remove.className='remove-note';remove.textContent='删除';
        remove.onclick=async()=>{
          if(busy||!confirm('确定删除「'+note.author+'」的便签？此操作无法撤销。'))return;
          busy=submit.disabled=true;
          try{
            await sync({action:'delete',session,id:note.id});
            receipt.textContent='已删除便签。';
          }catch{receipt.textContent=session?'删除未确认，请刷新后检查。':'管理登录已过期，请重新登录。';}
          finally{busy=submit.disabled=false;}
        };
        card.append(remove);
      }
      list.append(card);
    }

  }
  function choose(i){
    grid.style.setProperty("--paper",colors[i]);
    color=i;fields.text.style.background=colors[i];
    get('#colors').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
  }
  colors.forEach((c,i)=>{
    const button=document.createElement('button');button.type='button';
    button.style.background=c;button.setAttribute('aria-label',names[i]);
    button.onclick=()=>choose(i);get('#colors').append(button);
  });
  choose(0);
  async function sync(payload){
    const seq=++request;
    const response=await fetch(url,{method:payload?'POST':'GET',body:payload?JSON.stringify(payload):undefined,
      credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000)});
    const data=await response.json();
    if(data.code==='unauthorized')signOut();
    if(data.code==='occupied'&&seq===request){notes=data.notes;render();}
    if(!response.ok||!data.ok)throw Object.assign(new Error(data.error||'请求失败'),{code:data.code,reason:data.error});
    if(seq!==request)return;
    if(!payload)clientId=data.clientId||'';
    if(payload?.action==='login'){
      session=data.session;
      expiry=setTimeout(signOut,1800000);
    }
    if(payload?.action==='inbox'&&session===payload.session)inbox=data.inbox;
    if(payload?.action==='delete')inbox=inbox.filter(n=>n.id!==payload.id);
    if(data.notes&&JSON.stringify(data.notes)!==JSON.stringify(notes)){
      const previous=slot;
      notes=data.notes;render();
      if(!payload&&dialog.open&&!reading&&visible.checked&&slot!==previous&&previous>=0){
        slot=-1;updatePosition();
        receipt.textContent='该位置刚被占用，请重新选位。';
      }
    }else{
      updatePosition();renderCards();
    }
  }
  owner.onclick=async()=>{
    if(busy)return;
    if(session){
      const previous=session;
      signOut();
      try{await sync({action:'logout',session:previous});receipt.textContent='已退出管理。';}
      catch{receipt.textContent='本页已退出，未能确认服务端注销。';}
      return;
    }
    if(location.origin+location.pathname!==callback){receipt.textContent='请在正式展馆页面登录。';return;}
    if(fields.text.value.trim()&&!confirm('登录会离开本页，未发送的草稿将清空。继续吗？'))return;
    const state=crypto.randomUUID(), verifier=crypto.randomUUID()+crypto.randomUUID();
    const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
    const challenge=btoa(String.fromCharCode(...new Uint8Array(hash))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
    sessionStorage.setItem('wall-auth',JSON.stringify({state,verifier}));
    location.assign('https://github.com/login/oauth/authorize?'+new URLSearchParams({
      client_id:clientId,redirect_uri:callback,state,code_challenge:challenge,code_challenge_method:'S256'
    }));
  };
  async function resume(){
    document.querySelector('#visit-wall').click();
    open(null,true,false);
    busy=submit.disabled=true;
    try{
      const pending=JSON.parse(sessionStorage.getItem('wall-auth'));
      sessionStorage.removeItem('wall-auth');
      if(!pending||pending.state!==params.get('state')||!params.get('code'))throw Error();
      await sync({action:'login',code:params.get('code'),verifier:pending.verifier});
      await sync({action:'inbox',session});
      receipt.textContent='已进入馆主管理，有效期最长 30 分钟。';
    }catch{receipt.textContent='馆主登录未完成，请使用 ZimoCao 账号重试。';}
    finally{busy=submit.disabled=false;refresh();}
  }
  async function refresh(){
    if(!url||busy||refreshing||document.hidden)return;
    refreshing=true;
    try{await sync();}
    catch{if(!busy)receipt.textContent='公开便签暂时无法刷新。';}
    finally{refreshing=false;}
  }
  if(url){
    const refreshVisible=()=>{
      if(dialog.open||['wall','roam'].includes(document.body.dataset.mode))refresh();
    };
    setInterval(refreshVisible,15000);
    document.addEventListener('visibilitychange',refreshVisible);
    new MutationObserver(refreshVisible).observe(document.body,{attributeFilter:['data-mode']});
  }
  form.onsubmit=async e=>{
    e.preventDefault();
    if(readOnly||reading||busy||submit.disabled)return;
    if(!visible.checked&&(!privateOption.checked||privateOption.disabled)){
      receipt.textContent='请选择留言的可见范围。';return;
    }
    const payload={author:fields.author.value.trim(),text:fields.text.value.trim(),
      public:visible.checked,color,website:fields.website.value};
    if(!payload.author||!payload.text){receipt.textContent='请填写署名和留言内容。';return;}
    if(payload.public){
      if(slot<0){receipt.textContent='请先选择空位。';return;}
      payload.slot=slot;
    }
    if(preview&&!payload.public){
      receipt.textContent='本地预览不会保存私密留言，原文仍在输入框中。';
      receipt.scrollIntoView({block:'nearest'});
      return;
    }
    busy=submit.disabled=true;receipt.textContent='提交中…';
    let saved=false;
    try{
      if(preview){
        const id=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
        notes.unshift({...payload,id});
        render();
        try{localStorage.setItem(previewKey,JSON.stringify(notes));saved=true;}catch{}
      }else await sync(payload);
      fields.text.value='';resetComposer();get('#notes').scrollTop=0;
      receipt.textContent=preview?(saved?'已保存到此浏览器。':'浏览器未允许保存，仅本页可见。'):
        payload.public?'已贴到留言墙。':'已私密发送给馆主。';
      if(payload.public&&(!preview||saved))dialog.close();
    }catch(error){
      receipt.textContent=error.code==='occupied'?'该位置已被占用，请确认新位置后再提交。':
        error.reason|| (preview?'本地预览失败，原文已保留。':'暂时无法确认是否送达，请先刷新查看，以免重复提交。');
    }
    finally{busy=submit.disabled=false;receipt.scrollIntoView({block:'nearest'});}
  };
  get('#dismiss').onclick=()=>dialog.close();
  function open(ray,browse=false,refreshOnOpen=true){
    if(busy)return;
    receipt.textContent='';
    const hit=ray?.intersectObject?.(paperGroup,true).find(h=>h.object.userData.slot!==undefined);
    const index=hit?.object.userData.slot;
    selectedId=notes.find(n=>index!==undefined&&n.slot===index&&!n.reply)?.id||'';
    const prompt=pinned.get(index), detail=get('#pinned');
    detail.hidden=!prompt;
    if(prompt){detail.style.background=colors[prompt.color];detail.textContent=prompt.detail;}
    if(readOnly&&!prompt){
      detail.hidden=false;
      detail.textContent='留言墙暂时只读，待共享服务接通后即可贴便签。';
    }
    reading=readOnly||browse||!!selectedId||!!prompt;
    get('#wall-title').textContent=browse?'全部留言':reading?'查看便签':'写便签';
    fields.text.value='';fields.author.value='';
    resetComposer();
    renderCards();
    if(!hit&&ray?.intersectObject){
      const point=ray.intersectObject(board,false)[0]?.point;
      if(point){
        const p=board.worldToLocal(point.clone());
        const x=Math.round(p.x/.407+4.5),y=Math.round((.72-p.y)/.44);
        if(x>=0&&x<10)select(y*10+x);
      }
    }
    dialog.showModal();dialog.scrollTop=0;
    get('#notes').scrollTop=0;
    if(refreshOnOpen&&!prompt)refresh();
  }
  if(!readOnly)document.querySelector('#write').onclick=()=>open();
  render();
  if(returning&&url)queueMicrotask(resume);
  else refresh();
  return {board,open};
}
