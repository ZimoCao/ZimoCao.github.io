const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const canvas=document.createElement('canvas');canvas.className='shore-visitors';canvas.setAttribute('aria-hidden','true');document.body.append(canvas);
const ctx=canvas.getContext('2d');const visitors=[];const MAX_VISITORS=3;let last=0,next=performance.now()+10000,marks=[];
function escape(v){if(!v||v.fast)return;v.fast=true;const dir=v.right?-1:1;const exitY=clamp(v.y+random(-90,90),70,innerHeight-70);v.points=[{x:v.x,y:v.y},{x:v.edge-dir*45,y:exitY},{x:v.right?innerWidth+100:-100,y:clamp(exitY+random(-80,80),60,innerHeight-60)}];v.segment=0;v.u=0;v.previous={x:v.x-Math.cos(v.angle)*60,y:v.y-Math.sin(v.angle)*60};}
// Colour is revealed spatially at the shoreline, so the head and flippers
// regain colour as each part crosses onto land, independently of the tail.
const colourLayer=document.createElement('canvas');const colourCtx=colourLayer.getContext('2d');
function size(){canvas.width=colourLayer.width=innerWidth;canvas.height=colourLayer.height=innerHeight;}
addEventListener('resize',size);size();
let modelRenderer=null,modelScene,modelCamera,model,pendingSummon=false,oceanApi=null,modelLoading=false;
function shoreGap(){return Math.max(8,(innerWidth-1120)/2);}
const summon=document.querySelector('#summon-turtle');
function summonTurtle(){const gap=shoreGap();if(!modelRenderer){pendingSummon=true;return;}if(visitors.length>=MAX_VISITORS)return;spawn(gap);next=performance.now()+random(20000,45000);}
summon?.addEventListener('click',summonTurtle);
document.addEventListener('shore-ocean-ready',event=>{oceanApi=event.detail;prepareModel();});
async function prepareModel(){
 if(!oceanApi||modelRenderer||modelLoading)return;
 modelLoading=true;
 try{
  const T=await import('../../../vendor/shallow-ocean/three-r128.js');
  model=oceanApi.reefEcosystem.createShoreTurtle();
  if(model.material.uniforms.uPortfolioDirectColour)model.material.uniforms.uPortfolioDirectColour.value=1;
  model.material.uniforms.uCrawl={value:0};
  model.material.vertexShader=model.material.vertexShader.replace('uniform float stroke, turn, clock;', 'uniform float stroke, turn, clock; uniform float uCrawl;').replace('stroke - spanPow * 0.72','stroke + side * 1.57 * uCrawl - spanPow * 0.72').replace('sin(flapPhase) * 0.45','sin(flapPhase) * mix(0.45,0.18,uCrawl)').replace('pos = vec3(shoulderX, shoulderY, shoulderZ) + vec3(rx, ry, rz);','ry += sin(flapPhase) * 0.075 * uCrawl; pos = vec3(shoulderX, shoulderY, shoulderZ) + vec3(rx, ry, rz);');
  modelScene=new T.Scene();modelScene.add(model);
  model.geometry.computeBoundingBox();const box=model.geometry.boundingBox;const extent=Math.max(box.max.x-box.min.x,box.max.y-box.min.y)*.65;
  modelCamera=new T.OrthographicCamera(-extent,extent,extent,-extent,.1,100);modelCamera.position.set(0,0,20);modelCamera.lookAt(0,0,0);
  modelRenderer=new T.WebGLRenderer({alpha:true,antialias:true});modelRenderer.setSize(128,128);modelRenderer.setClearColor(0,0);if(pendingSummon){pendingSummon=false;summonTurtle();}
 }catch(error){console.warn('Shore turtle unavailable',error);}finally{modelLoading=false;}
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const random=(a,b)=>a+Math.random()*(b-a);
function curve(v,u){const ps=v.points,i=v.segment;const a=ps[i-1]||v.previous||ps[i],b=ps[i],c=ps[i+1],d=ps[i+2]||c;const result={};for(const axis of ['x','y'])result[axis]=.5*((2*b[axis])+(-a[axis]+c[axis])*u+(2*a[axis]-5*b[axis]+4*c[axis]-d[axis])*u*u+(-a[axis]+3*b[axis]-3*c[axis]+d[axis])*u*u*u);return result;}
function spawn(gap){if(visitors.length>=MAX_VISITORS)return;const available=[.7,1,1.35].filter(size=>!visitors.some(v=>v.size===size));const size=available[Math.floor(Math.random()*available.length)];const hit=document.createElement('button');hit.className='shore-visitor-hit';hit.hidden=true;document.body.append(hit);const right=Math.random()>.5,dir=right?-1:1,edge=right?innerWidth-gap:gap;const y=random(100,Math.max(101,innerHeight-230));const exitY=clamp(y+random(150,240),80,innerHeight-70);const points=[{x:right?innerWidth+100:-100,y:clamp(y-80,60,innerHeight-60)},{x:edge-dir*40,y},{x:edge+dir*45,y:y+30},{x:edge+dir*random(80,140),y:clamp(y+random(70,120),60,innerHeight-60)},{x:edge+dir*random(40,110),y:clamp(exitY-35,60,innerHeight-60)},{x:edge-dir*45,y:exitY},{x:right?innerWidth+100:-100,y:clamp(exitY+60,60,innerHeight-60)}];const v={size,hit,right,edge,points,segment:0,u:0,x:points[0].x,y:points[0].y,angle:right?Math.PI:0,phase:0,fast:false,lastMark:points[0]};hit.setAttribute('aria-label',document.documentElement.lang==='en'?'Send this turtle back to the sea':'让这只海龟返回海里');hit.onclick=()=>escape(v);visitors.push(v);}
function turtle(v,dt){
 const land=clamp((v.right?v.edge-v.x:v.x-v.edge)/40,0,1);
 v.phase+=dt*(land?3.7:2.4)*(v.fast?1.8:1);
 model.material.uniforms.stroke.value=v.phase;model.material.uniforms.clock.value=v.phase;
 model.material.uniforms.uCrawl.value=land;model.material.uniforms.uCausticsIntensity.value=(1-land)*1.1;model.material.uniforms.uWaterClarity.value=.55+land*.35;
 model.rotation.z=Math.sin(v.phase)*.025*land;modelRenderer.render(modelScene,modelCamera);
 ctx.globalAlpha=.62+.38*land;
 ctx.filter='grayscale(1)';ctx.drawImage(modelRenderer.domElement,-36*v.size,-36*v.size,72*v.size,72*v.size);ctx.filter='none';
 colourCtx.save();colourCtx.setTransform(ctx.getTransform());colourCtx.globalAlpha=ctx.globalAlpha;
 colourCtx.drawImage(modelRenderer.domElement,-36*v.size,-36*v.size,72*v.size,72*v.size);colourCtx.restore();ctx.globalAlpha=1;
}
let painted=false;
function clearVisitorLayers(){if(!painted)return;ctx.clearRect(0,0,canvas.width,canvas.height);colourCtx.clearRect(0,0,colourLayer.width,colourLayer.height);painted=false;}
function tick(now){
 requestAnimationFrame(tick);if(!ctx)return;
 if(document.hidden)return;
 const gap=shoreGap();
 if(reduced.matches){for(const v of visitors)v.hit.remove();visitors.length=0;marks=[];clearVisitorLayers();return;}
 if(visitors.length<MAX_VISITORS&&modelRenderer&&now>next){spawn(gap);next=now+random(20000,45000);}
 if(!visitors.length&&!marks.length){clearVisitorLayers();last=now;return;}
 // A small visitor overlay does not need a full-screen 60 Hz compositing pass.
 if(now-last<1000/30)return;
 const dt=Math.min((now-last)/1000,.05);last=now;
 ctx.clearRect(0,0,canvas.width,canvas.height);colourCtx.clearRect(0,0,colourLayer.width,colourLayer.height);painted=true;
 marks=marks.filter(m=>now-m.at<16000);for(const m of marks){ctx.fillStyle=`rgba(106,155,160,${.12*(1-(now-m.at)/16000)})`;ctx.beginPath();ctx.ellipse(m.x,m.y,5,2.5,m.a,0,7);ctx.fill();}
 for(const v of [...visitors])updateVisitor(v,now,dt);
 if(!visitors.length)return;
 const mask=colourCtx.createLinearGradient(0,0,innerWidth,0);
 mask.addColorStop(0,'transparent');mask.addColorStop((gap-6)/innerWidth,'transparent');mask.addColorStop((gap+8)/innerWidth,'#000');
 mask.addColorStop((innerWidth-gap-8)/innerWidth,'#000');mask.addColorStop((innerWidth-gap+6)/innerWidth,'transparent');mask.addColorStop(1,'transparent');
 colourCtx.save();colourCtx.globalCompositeOperation='destination-in';colourCtx.fillStyle=mask;colourCtx.fillRect(0,0,innerWidth,innerHeight);colourCtx.restore();
 ctx.drawImage(colourLayer,0,0);
}
function updateVisitor(v,now,dt){
 const land=clamp((v.right?v.edge-v.x:v.x-v.edge)/40,0,1);
 const speed=(32*(1-land)+13*land)*(v.fast?3.2:1)*(1-land*.16+land*.16*Math.sin(v.phase*2));
 const start=v.points[v.segment],end=v.points[v.segment+1];v.u+=speed*dt/Math.max(30,Math.hypot(end.x-start.x,end.y-start.y));
 if(v.u>=1){v.u-=1;v.segment++;if(v.segment>=v.points.length-1){v.hit.remove();visitors.splice(visitors.indexOf(v),1);return;}}
 const pos=curve(v,v.u),ahead=curve(v,Math.min(1,v.u+.015));const desired=Math.atan2(ahead.y-pos.y,ahead.x-pos.x);const delta=Math.atan2(Math.sin(desired-v.angle),Math.cos(desired-v.angle));v.angle+=delta*Math.min(1,dt*3);v.x=pos.x;v.y=pos.y;
 if(land>.2&&Math.hypot(v.x-v.lastMark.x,v.y-v.lastMark.y)>15*v.size){v.lastMark={x:v.x,y:v.y};for(const side of [-1,1])marks.push({x:v.x+Math.sin(v.angle)*side*12*v.size,y:v.y-Math.cos(v.angle)*side*12*v.size,at:now,a:v.angle});}
 ctx.save();ctx.translate(v.x,v.y);ctx.rotate(v.angle+Math.PI/2);ctx.shadowColor='#14252b30';ctx.shadowBlur=4+land*2;ctx.shadowOffsetY=land*2;ctx.shadowColor=land>.2?'#14252b30':'transparent';turtle(v,dt);ctx.restore();
 const radius=Math.max(24,32*v.size);v.hit.hidden=false;v.hit.style.width=v.hit.style.height=radius*2+'px';v.hit.style.left=(v.x-radius)+'px';v.hit.style.top=(v.y-radius)+'px';
}
requestAnimationFrame(tick);
