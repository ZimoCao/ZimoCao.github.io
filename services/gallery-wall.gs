// Standalone Google Apps Script. Deploy as owner, allow anonymous web access.
function answer(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
function storedNotes(store,visible=true) {
  const all=store.getProperties();
  return Object.keys(all).filter(k=>k.startsWith('note_')).map(k=>JSON.parse(all[k]))
    .filter(n=>n.public===visible&&!n.reply).sort((a,b)=>b.created-a.created);
}
function doGet() {
  const store=PropertiesService.getScriptProperties();
  const clientId=store.getProperty('GITHUB_CLIENT_SECRET') && store.getProperty('GITHUB_CLIENT_ID');
  return answer({ok:true,notes:storedNotes(store),clientId});
}
function login(input,store){
  const denied=()=>answer({error:'仅馆主可以管理便签。'});
  const client_id=store.getProperty('GITHUB_CLIENT_ID'),client_secret=store.getProperty('GITHUB_CLIENT_SECRET');
  if(!client_id||!client_secret||typeof input.code!=='string'||!input.code||
    typeof input.verifier!=='string'||!/^[\w-]{43,128}$/.test(input.verifier))return denied();
  try {
    const res=UrlFetchApp.fetch('https://github.com/login/oauth/access_token',{
      method:'post',headers:{Accept:'application/json'},followRedirects:false,
      payload:{client_id,client_secret,code:input.code,code_verifier:input.verifier,
        redirect_uri:'https://zimocao.github.io/gallery.html'}
    });
    const token=JSON.parse(res.getContentText()).access_token;
    if(!token)return denied();
    const user=UrlFetchApp.fetch('https://api.github.com/user',{
      headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'},followRedirects:false
    });
    if(JSON.parse(user.getContentText()).id!==193371686)return denied();
    const session=Utilities.getUuid()+Utilities.getUuid();
    CacheService.getScriptCache().put('owner:'+session,'yes',1800);
    return answer({ok:true,session});
  }catch(err){return denied();}
}
function doPost(e) {
  let input;
  try {
    if(e.postData.contents.length>4096)return answer({error:'提交内容过长'});
    input=JSON.parse(e.postData.contents);
    if(!input||typeof input!=='object'||Array.isArray(input))return answer({error:'格式错误'});
  } catch(err){return answer({error:'格式错误'});}
  const store=PropertiesService.getScriptProperties();
  if(input.action==='login')return login(input,store);
  const lock=LockService.getScriptLock();
  if (!lock.tryLock(4000)) return answer({error:'请稍后再试'});
  try {
    if(input.action){
      const cache=CacheService.getScriptCache(),key='owner:'+input.session;
      if(!/^[a-f0-9-]{72}$/i.test(input.session||'')||cache.get(key)!=='yes')
        return answer({error:'请重新登录',code:'unauthorized'});
      if(input.action==='logout'){cache.remove(key);return answer({ok:true});}
      const inbox=storedNotes(store,false);
      if(input.action==='inbox')return answer({ok:true,inbox});
      const notes=storedNotes(store).concat(inbox);
      if(input.action!=='delete'||!notes.some(n=>n.id===input.id&&!n.reply))
        return answer({error:'未找到便签'});
      // Clean up legacy replies only when their original note is deleted.
      const all=store.getProperties();
      for(const key of Object.keys(all)){
        if(key.startsWith('note_')&&JSON.parse(all[key]).reply===input.id)store.deleteProperty(key);
      }
      store.deleteProperty('note_'+input.id);
      return answer({ok:true,notes:storedNotes(store)});
    }
    if(input.reply)return answer({error:'仅支持独立便签，请刷新页面后新建。'});
    const body=typeof input.text==='string'?input.text.trim():'';
    const author=typeof input.author==='string'?input.author.trim():'';
    const color=Number(input.color);
    if(!body || !author || body.length>220 || author.length>20 || /[\r\n]/.test(author)
      || !Number.isInteger(color) || color<0 || color>4 || input.website) return answer({error:'请检查内容和署名'});
    const now=Date.now();
    const notes=storedNotes(store);
    const visible=input.public===true;
    if(typeof input.public!=='boolean')return answer({error:'请选择可见范围'});
    if(!visible&&(!store.getProperty('GITHUB_CLIENT_ID')||!store.getProperty('GITHUB_CLIENT_SECRET')))
      return answer({error:'私密留言暂未开放'});
    const existing=visible?notes:storedNotes(store,false);
    if(!visible&&existing.length>=80)return answer({error:'私密收件箱已满'});
    if(existing.some(n=>n.author===author&&now-n.created<5000))
      return answer({error:'请稍等几秒再贴下一张便签'});
    const note={id:Utilities.getUuid(),created:now,text:body,author,color,public:visible};
    if(visible){
      const slot=input.slot;
      // 10 columns, 5 rows. The two centre spaces at the top are reserved.
      if(!Number.isInteger(slot)||slot<0||slot>=50||slot===4||slot===5||notes.some(n=>n.slot===slot)){
        return answer({error:'位置不可用，请重新选位',code:'occupied',notes});
      }
      note.slot=slot;
    }
    store.setProperty('note_'+note.id,JSON.stringify(note));
    return answer({ok:true,notes:storedNotes(store)});
  } catch(err) { return answer({error:'未能确认投递，请稍后检查'}); }
  finally {lock.releaseLock();}
}
