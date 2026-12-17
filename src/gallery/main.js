import {createWall} from './guestbook.js';
import {makePicker} from './picker.js';
import {floorAt} from './coast-walk.js';
import {assetUrl} from '../shared/asset-url.js';
import {Water} from 'three/addons/objects/Water.js';
import {makeDeck,decks,names} from './media/prepared-player.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const status=document.querySelector('#status');
document.body.dataset.ui='natural';
try {
const scene=new T.Scene();scene.background=new T.Color('#dedbd3');scene.fog=new T.Fog('#dedbd3',65,220);
const renderer=new T.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;let shadowElapsed=0;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.88;document.querySelector('#scene').append(renderer.domElement);
const camera=new T.PerspectiveCamera(48,innerWidth/innerHeight,.065,330);
const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;
controls.enablePan=false;
const exteriorTarget=new T.Vector3(-2,1.3,-5);
function overview(){
  camera.position.set(-25,10,29).sub(exteriorTarget)
    .multiplyScalar(Math.max(1,.86/camera.aspect)).add(exteriorTarget);
  controls.target.copy(exteriorTarget);
  controls.enabled=true;
  controls.minDistance=23;
  controls.maxDistance=Math.max(85,camera.position.distanceTo(exteriorTarget)+5);
  controls.maxPolarAngle=Math.PI*.525;
  controls.update();
}
overview();
const ambient=new T.HemisphereLight(0xeaf4ff,0x9a8c78,.42);scene.add(ambient);const sun=new T.DirectionalLight(0xfff1da,2.0);sun.position.set(24,10,2);sun.target.position.set(0,0,-6);scene.add(sun.target);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.012;sun.shadow.radius=4;sun.shadow.bias=-.00015;Object.assign(sun.shadow.camera,{left:-22,right:22,top:30,bottom:-30});scene.add(sun);
const pmrem=new T.PMREMGenerator(renderer);const envScene=new RoomEnvironment();const envMap=pmrem.fromScene(envScene,.04);scene.environment=envMap.texture;scene.environmentIntensity=.13;envScene.dispose();pmrem.dispose();
const concrete=new T.MeshStandardMaterial({color:0xb7b2a7,roughness:.85});const stone=concrete;const bronze=new T.MeshStandardMaterial({color:0x35332f,roughness:.65});const brass=bronze;const dark=bronze;
function box(x,y,z,w,h,d,mat=concrete){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);return m;}
const loader=new T.TextureLoader();function pbr(asset,repeat){const maps={};for(const [key,suffix] of [['map','Color'],['normalMap','NormalGL'],['roughnessMap','Roughness']]){const t=loader.load(assetUrl('materials/')+asset+'/'+asset+'_1K-JPG_'+suffix+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...repeat);t.anisotropy=8;if(key==='map')t.colorSpace=T.SRGBColorSpace;maps[key]=t;}return new T.MeshStandardMaterial({...maps,normalScale:new T.Vector2(.3,.3),roughness:.8});}
async function loadArchitecture(){const error=document.querySelector('#error');for(let attempt=0;attempt<3;attempt++){try{const response=await fetch(assetUrl('models/coast-gallery.glb'),{cache:attempt?'reload':'default'});if(!response.ok)throw Error('HTTP '+response.status);const buffer=await response.arrayBuffer();const model=await new Promise((resolve,reject)=>new GLTFLoader().parse(buffer,assetUrl(''),resolve,reject));
    model.scene.traverse(o=>{
      if (!o.isMesh) return;
      o.castShadow=!o.material.transparent;
      o.receiveShadow=true;
      if(o.material.map) o.material.map.anisotropy=4;
      if(o.material.transparent) o.material.depthWrite=false;
    });
    scene.add(model.scene);
    renderer.shadowMap.needsUpdate=true;
    status.textContent=document.title;
    requestAnimationFrame(()=>requestAnimationFrame(revealInterior));
    error.replaceChildren();return;}catch(e){if(attempt<2){await new Promise(resolve=>setTimeout(resolve,800*(attempt+1)));continue;}error.textContent='建筑模型下载失败，请确认预览服务仍在运行。';const retry=document.createElement('button');retry.textContent='重新加载建筑';retry.onclick=()=>{error.replaceChildren();loadArchitecture();};error.append(retry);}}}loadArchitecture();
const waterNormals=loader.load(assetUrl('water/waternormals.jpg'),t=>{t.wrapS=t.wrapT=T.RepeatWrapping;});waterNormals.wrapS=waterNormals.wrapT=T.RepeatWrapping;
const sea=new Water(new T.PlaneGeometry(460,460,200,200),{textureWidth:256,textureHeight:256,waterNormals,sunDirection:new T.Vector3(1,.5,0).normalize(),sunColor:0xfff1da,waterColor:0x376b69,distortionScale:3.0,fog:true,alpha:1});sea.rotation.x=-Math.PI/2;sea.position.set(-2,-5.32,-6);scene.add(sea);
// Layered GPU swell, with analytic slope added to the official water shading.
sea.material.vertexShader=sea.material.vertexShader.replace('void main() {',`void main() {
vec3 oceanPosition=position;vec2 p=vec2(position.x-2.0,-position.y-6.0);float depth=smoothstep(7.0,24.0,length(p+vec2(2.,6.)));
float w1=.18*sin(p.x*.48+p.y*.09+time*1.35);float w2=.07*sin(p.x*.95-p.y*.22+time*1.9);float w3=.035*sin(p.x*1.7+p.y*.6+time*2.5);oceanPosition.z+=(w1+w2+w3)*depth;
`).replaceAll('vec4( position, 1.0 )','vec4( oceanPosition, 1.0 )');
sea.material.fragmentShader=sea.material.fragmentShader.replace('float rf0 = 0.3;','float rf0 = 0.035;').replace('vec3 surfaceNormal = normalize( noise.xzy * vec3( 1.5, 1.0, 1.5 ) );',`vec2 p=worldPosition.xz;float depth=smoothstep(7.0,24.0,length(p+vec2(2.,6.)));vec2 slope=vec2(.18*.48,.18*.09)*cos(p.x*.48+p.y*.09+time*1.35)+vec2(.07*.95,-.07*.22)*cos(p.x*.95-p.y*.22+time*1.9)+vec2(.035*1.7,.035*.6)*cos(p.x*1.7+p.y*.6+time*2.5);vec3 surfaceNormal=normalize(vec3(-slope.x*depth+noise.x*.45,1.0,-slope.y*depth+noise.y*.45));`).replace('vec3 outgoingLight = albedo;',`float coast=1.0-smoothstep(9.0,28.0,length(worldPosition.xz+vec2(2.,6.)));vec3 outgoingLight=mix(albedo,albedo*vec3(1.12,1.12,.91)+vec3(.025,.04,.025),coast*.4);`);sea.material.needsUpdate=true;
// Reflection target is kept small; updates are throttled independently of animated ripples.
const reflectWater=sea.onBeforeRender;let lastReflection=-Infinity;sea.onBeforeRender=function(...args){const now=performance.now();if(now-lastReflection<120)return;lastReflection=now;reflectWater.apply(this,args);};
// Foam follows the rocky perimeter instead of a straight beach.
const surfUniforms={time:{value:0}};
const surfMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:surfUniforms,vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`varying vec2 vUv;uniform float time;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 p=(vUv-.5)*44.;
  float r=length(p*vec2(1.,.96))+2.4*noise(p*.38+time*.07);
  float ring=smoothstep(10.,14.,r)*(1.-smoothstep(14.,19.,r));
  float lace=noise(p*3.+time*.28);
  float wash=smoothstep(.43,.94,sin(r*3.+time*2.+lace*3.));
  gl_FragColor=vec4(.8,.88,.87,ring*wash*lace*.74);
}`});
const surf=new T.Mesh(new T.PlaneGeometry(44,44),surfMat);
surf.rotation.x=-Math.PI/2;
surf.position.set(-2,-5.22,-6);
scene.add(surf);
let oceanTime=0;
function updateOcean(dt){oceanTime+=dt;surfUniforms.time.value=oceanTime;sea.material.uniforms.time.value=oceanTime*.6;}
const exhibits = [];
const data = [
  ['Research', 'ProCap', '木板上的冲浪者是投影，旁边的花瓶是实物。ProCap 让模型分别描述真实场景与投影内容。我们构建了 RGBP 数据集，并分别评估两类描述。论文发表于 IEEE VR 2026。', 'research_procap'],
  ['Projects', '绘影·草把龙', '一个面向非遗美育的互动系统。学生可以跟着示范练习舞龙动作，也能通过互动问答了解草把龙的传统。', 'project_caobalong'],
  ['Projects', 'Moomit', '把一句口头计划变成可执行的任务。Moomit 根据语音输入提出任务拆分建议，确认后写入任务列表。你可以在日历和进度视图中查看安排，也可以随时调整或撤销。', 'project_moomit'],
  ['Honors', '探索的刻度', '2025、2026 年获国家奖学金，2026 年获比亚迪奖学金。同年获第十四届全国大学生数字媒体科技作品及创意竞赛国家级一等奖、全国大学生数学建模竞赛省级一等奖。', 'honors'],
  ['Experience', '大学经历', '2024 年起就读于西南大学软件工程专业，关注计算机视觉、多模态模型和空间增强现实。校园里，我担任过学院辩论队负责人，组织训练与比赛，也参加过暑期「三下乡」社会实践。', 'experience'],
];
function lazyDeck(create){let instance=null;function get(){return instance||(instance=create());}return {get page(){return instance?.page||0;},get playing(){return instance?.playing||false;},get count(){return instance?.count;},setPage(n){return get().setPage(n);},restart(){const d=get();if(d.restart)d.restart();else{d.setPage(0);d.play();}},pause(){instance?.pause();},reset(){if(instance?.reset)instance.reset();},play(){get().play();},get loaded(){return !!instance;}};}
const activeDecks={};
function projectorPosition(x,z){return new T.Vector3(x-Math.sign(x)*2.3,3.38,z);}
function projectionHaze(x,y,z,width,height){const source=projectorPosition(x,z);const corners=[new T.Vector3(x,y-height/2,z-width/2),new T.Vector3(x,y-height/2,z+width/2),new T.Vector3(x,y+height/2,z+width/2),new T.Vector3(x,y+height/2,z-width/2)];const positions=[],along=[];for(let i=0;i<4;i++){for(const [p,t]of [[source,0],[corners[i],1],[corners[(i+1)%4],1]]){positions.push(...p.toArray());along.push(t);}}const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('along',new T.Float32BufferAttribute(along,1));const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:'attribute float along;varying float vAlong;void main(){vAlong=along;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying float vAlong;void main(){float a=.018*(1.0-vAlong*.7)*smoothstep(0.0,.06,vAlong);gl_FragColor=vec4(.85,.87,.78,a);}'});scene.add(new T.Mesh(geometry,material));const lens=new T.Mesh(new T.SphereGeometry(.032,8,6),new T.MeshBasicMaterial({color:0xffedc9}));lens.position.copy(source);scene.add(lens);}
function displayScreen(index,x,y,z,rotation,width){const height=width*((index===0||index===4)?9/16:10/16);projectionHaze(x,y,z,width,height);const group=new T.Group();group.position.set(x,y,z);group.rotation.y=rotation;scene.add(group);const keys=['research','caobalong','moomit','honors','experience'];const mediaPath=assetUrl('exhibit-media/')+keys[index]+'/';const posterPaths=[assetUrl('exhibit-media/research/poster-cover.jpg'),assetUrl('exhibit-media/caobalong/poster.jpg'),assetUrl('prepared-slides/moomit/01.png'),assetUrl('prepared-slides/honors/01.png'),assetUrl('exhibit-media/experience/poster.jpg')];const texture=loader.load(posterPaths[index]);texture.colorSpace=T.SRGBColorSpace;
// Receiver-only projection: exact 16:10 bounds; no circular spotlight spills onto timber.
const clothMaterial=new T.MeshBasicMaterial({map:texture,toneMapped:false});const cloth=new T.Mesh(new T.PlaneGeometry(width,height),clothMaterial);const moduleKey=keys[index];const createDeck=()=>{
  const setImage=map=>{ clothMaterial.map=map;clothMaterial.needsUpdate=true; };
  if(moduleKey==='honors'||moduleKey==='moomit'){
    const images=new Map();
    return makeDeck(moduleKey,image=>{
      if(!images.has(image.src)){
        const map=new T.Texture(image);
        map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.needsUpdate=true;
        images.set(image.src,map);
      }
      setImage(images.get(image.src));
    });
  }
  const dragon=moduleKey==='caobalong';
  const video=document.createElement('video');
  video.muted=true;video.loop=true;video.playsInline=true;
  video.src=dragon?assetUrl('projects/caobalong-narrated.mp4?v=blackbars-trimmed5'):mediaPath+'ppt-autoplay.mp4';
  const map=new T.VideoTexture(video);
  map.colorSpace=T.SRGBColorSpace;
  let starts=[0],active=false;
  const timing=fetch(dragon?assetUrl('projects/caobalong-narrated-timing.json'):mediaPath+'ppt-timing.json')
    .then(r=>r.json()).then(d=>{starts=d.starts;}).catch(console.warn);
  function show(){if(active&&!video.seeking&&video.readyState>=2){setImage(map);map.needsUpdate=true;}}
  for(const event of ['loadeddata','seeked','playing'])video.addEventListener(event,show);
  function play(){active=true;video.play().then(show).catch(()=>{});}
  return {
    get count(){return starts.length>1?starts.length:({research:16,caobalong:4,experience:7})[moduleKey]},
    get page(){return Math.max(0,starts.findLastIndex(t=>video.currentTime+.001>=t))},
    get playing(){return !video.paused},
    restart(){video.currentTime=dragon?0:1.2;play();},
    async setPage(n){await timing;if(active)video.currentTime=starts[(n+starts.length)%starts.length];},
    reset(){active=false;video.pause();video.currentTime=dragon?0:1.2;setImage(texture);},
    pause(){video.pause();},play
  };
};
activeDecks[moduleKey]=lazyDeck(createDeck);cloth.userData.index=index;cloth.userData.id=data[index][3];group.add(cloth);exhibits.push(cloth);const mount=projectorPosition(x,z);const body=box(mount.x,mount.y,mount.z,.26,.12,.2,bronze);body.lookAt(new T.Vector3(x,y,z));const ceiling=3.7;const rodBottom=mount.y+.06;box(mount.x,(rodBottom+ceiling)/2,z,.035,ceiling-rodBottom,.035,bronze);box(mount.x,ceiling,z,.15,.035,.15,bronze);}
const caseWood=pbr('WoodFloor051',[.8,.8]);
const cases=[
  {word:'Research',side:1,z:-4.2},
  {word:'Projects',side:1,z:-10.45},
  {word:'Honors',side:1,z:0,rear:true},
  {word:'Experience',side:-1,z:-2.87}
];
const caseFor=i=>cases[[0,1,1,2,3][i]];
for(const station of cases){
  const {word,side,z,rear}=station;
  const start=scene.children.length;
  const width=rear?3.58:side===1?3.94:3.48;
  box(side*4.25,.44,z,.76,.88,width,caseWood);
  box(side*4.57,1.94,z,.12,2.12,width,caseWood);
  box(side*4.25,3.07,z,.76,.14,width,caseWood);
  for(const dz of [-1,1]) box(side*4.25,1.94,z+dz*(width/2-.045),.76,2.12,.09,caseWood);
  const c=document.createElement('canvas');c.width=1536;c.height=256;const ctx=c.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='500 120px Manrope, sans-serif';ctx.strokeStyle='rgba(232,209,170,.3)';ctx.lineWidth=2;ctx.strokeText(word.toUpperCase(),768,132);ctx.fillStyle='rgba(37,25,15,.72)';ctx.fillText(word.toUpperCase(),768,127);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;const inscription=new T.Mesh(new T.PlaneGeometry(2.7,.45),new T.MeshStandardMaterial({map,transparent:true,roughness:1,depthWrite:false}));inscription.rotation.y=-side*Math.PI/2;inscription.position.set(side*3.862,.44,z);scene.add(inscription);
for(const [i,offset,width] of [[0,0,3],[1,-.92,1.73],[2,.92,1.73],[3,0,2.96],[4,0,2.94]]){
  if(caseFor(i)!==station)continue;
  displayScreen(i,side*4.38,1.93,z+offset,-side*Math.PI/2,width);
}
  const assembly=new T.Group();
  assembly.name=word;
  assembly.add(...scene.children.slice(start));
  if(rear){
    assembly.rotation.y=Math.PI/2;
    assembly.position.set(2.59,0,-9.98);
  }
  scene.add(assembly);
  station.center=new T.Vector3(side*4.38,1.93,z).applyQuaternion(assembly.quaternion).add(assembly.position);
  station.normal=new T.Vector3(-side,0,0).applyQuaternion(assembly.quaternion);
}
const coastalBounce=new T.DirectionalLight(0xdde6e8,.18);coastalBounce.position.set(15,4,-8);coastalBounce.target.position.set(-5,1,-8);scene.add(coastalBounce,coastalBounce.target);
// Soft cool skylight fills the courtyard while the low sun draws long warm shadows.
const skyFill=new T.DirectionalLight(0xdde7ed,.15);skyFill.position.set(0,15,-12);skyFill.target.position.set(0,0,-12);scene.add(skyFill,skyFill.target);


// Quiet ceiling downlights on the existing track. Only the sun casts realtime shadows.
const nightLights=[];const lampMaterial=new T.MeshStandardMaterial({color:0xffe3b6,emissive:0xffcf90,emissiveIntensity:0,roughness:.6});
for(const [x,y,z] of [[-3,3.35,-3],[3,3.35,-4.2],[3,3.35,-10.45],[2.5,3.35,-12.9],[-6.7,2.95,-4.6],[1,7.2,-4.5],[0,3.4,-11]]){
  const light=new T.PointLight(0xffce98,0,7,2);
  light.position.set(x,y,z);
  scene.add(light);
  nightLights.push(light);
}
// Distant sky objects are centred on the camera so they never enter the gallery.
const nightSky=new T.Group();scene.add(nightSky);const starsPositions=[],starColors=[];let skySeed=1623;function skyRandom(){skySeed=(skySeed*1664525+1013904223)>>>0;return skySeed/4294967296;}
for(let i=0;i<1300;i++){const y=.08+skyRandom()*.92,a=skyRandom()*Math.PI*2,r=Math.sqrt(1-y*y);starsPositions.push(r*Math.cos(a)*180,y*180,r*Math.sin(a)*180);const v=.45+skyRandom()*.55;starColors.push(v*(i%5===0?.76:1),v*.94,v*(i%5===0?1:.85));}
const starGeo=new T.BufferGeometry();starGeo.setAttribute('position',new T.Float32BufferAttribute(starsPositions,3));starGeo.setAttribute('color',new T.Float32BufferAttribute(starColors,3));
const starSpriteCanvas=document.createElement('canvas');starSpriteCanvas.width=starSpriteCanvas.height=32;const sg=starSpriteCanvas.getContext('2d');const gradient=sg.createRadialGradient(16,16,0,16,16,16);gradient.addColorStop(0,'rgba(255,255,255,1)');gradient.addColorStop(.18,'rgba(255,255,255,.9)');gradient.addColorStop(1,'rgba(255,255,255,0)');sg.fillStyle=gradient;sg.fillRect(0,0,32,32);const starMaterial=new T.PointsMaterial({size:1.38,map:new T.CanvasTexture(starSpriteCanvas),vertexColors:true,transparent:true,opacity:0,depthWrite:false,fog:false,toneMapped:false});const twinkle={value:0};starMaterial.onBeforeCompile=shader=>{shader.uniforms.skyTime=twinkle;shader.vertexShader='uniform float skyTime;varying float sparkle;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('gl_PointSize = size;',`float seed=fract(sin(dot(position,vec3(12.9898,78.233,37.719)))*43758.5453);sparkle=.72+.28*sin(skyTime*(.45+seed)+seed*70.0);gl_PointSize=size*(.45+pow(seed,5.0)*1.9);`);shader.fragmentShader='varying float sparkle;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a *= sparkle;\n#include <opaque_fragment>');};nightSky.add(new T.Points(starGeo,starMaterial));
const moonCanvas=document.createElement('canvas');moonCanvas.width=moonCanvas.height=256;const mg=moonCanvas.getContext('2d');mg.fillStyle='#dedbd0';mg.beginPath();mg.arc(128,128,118,0,Math.PI*2);mg.fill();for(let i=0;i<100;i++){const x=30+skyRandom()*196,y=30+skyRandom()*196;mg.fillStyle='rgba(93,94,89,.1)';mg.beginPath();mg.arc(x,y,2+skyRandom()*12,0,Math.PI*2);mg.fill();}const moonTex=new T.CanvasTexture(moonCanvas);moonTex.colorSpace=T.SRGBColorSpace;const moonMaterial=new T.SpriteMaterial({map:moonTex,transparent:true,opacity:0,depthWrite:false,fog:false,color:0xd8dfed});const moon=new T.Sprite(moonMaterial);moon.position.set(60,59,137).normalize().multiplyScalar(175);moon.scale.set(6,6,1);nightSky.add(moon);
const meteorPositions=new Float32Array(6);const meteorGeo=new T.BufferGeometry();meteorGeo.setAttribute('position',new T.BufferAttribute(meteorPositions,3));const meteorMaterial=new T.LineBasicMaterial({color:0xc9d9ee,transparent:true,opacity:0,depthWrite:false,fog:false});const meteor=new T.Line(meteorGeo,meteorMaterial);nightSky.add(meteor);let meteorWait=7,meteorAge=-1;const meteorStart=new T.Vector3(),meteorDirection=new T.Vector3();let skyTime=0;
function updateNightSky(dt){skyTime+=dt;twinkle.value=skyTime;nightSky.position.copy(camera.position);const night=1-T.MathUtils.smoothstep(Math.sin((solarHour-6)/24*Math.PI*2),-.25,.05);starMaterial.opacity=night;moonMaterial.opacity=night*.85;nightSky.visible=night>.001;meteorWait-=dt;if(meteorAge<0&&meteorWait<=0&&night>.7){meteorStart.set(-75+skyRandom()*145,55+skyRandom()*45,125);meteorDirection.set(-38,-23,8);meteorAge=0;meteorWait=5+skyRandom()*8;}if(meteorAge>=0){meteorAge+=dt;const head=meteorStart.clone().addScaledVector(meteorDirection,meteorAge);const tail=head.clone().addScaledVector(meteorDirection,-.22);meteorPositions.set(head.toArray(),0);meteorPositions.set(tail.toArray(),3);meteorGeo.attributes.position.needsUpdate=true;meteorMaterial.opacity=night*Math.sin(Math.min(1,meteorAge/1.1)*Math.PI)*.7;if(meteorAge>1.1){meteorAge=-1;meteorMaterial.opacity=0;}}}
const dial=document.querySelector('#solar-clock');
const readout=document.querySelector('#clock-readout');
let solarHour=10,solarRunning=true,cycleTime=10;

function solarPosition(hour){const a=(hour-6)/24*Math.PI*2;return new T.Vector3(Math.cos(a)*40,Math.sin(a)*38,-12+Math.sin(a)*14);}
function cycleHour(t){t=((t%45)+45)%45;return t<30?6+t/30*12:(18+(t-30)/15*12)%24;}
function hourCycle(hour){return hour>=6&&hour<18?(hour-6)/12*30:30+((hour-18+24)%24)/12*15;}
function setSun(hour){solarHour=hour;sun.position.copy(solarPosition(hour));const elevation=Math.sin((hour-6)/24*Math.PI*2);const daylight=T.MathUtils.smoothstep(elevation,-.08,.3);sun.intensity=Math.max(0,elevation)*1.5;sea.material.uniforms.sunDirection.value.copy(sun.position).sub(sun.target.position).normalize();sea.material.uniforms.sunColor.value.copy(sun.color).multiplyScalar(Math.max(0,elevation));const night=1-T.MathUtils.smoothstep(elevation,-.06,.18);nightLights.forEach(light=>light.intensity=6+night*14);lampMaterial.emissiveIntensity=night*.65;sun.color.copy(new T.Color(0xffbf86).lerp(new T.Color(0xfff3de),Math.min(1,Math.max(0,elevation)*1.4)));ambient.intensity=.16+daylight*.65;coastalBounce.intensity=.02+daylight*.16;skyFill.intensity=.025+daylight*.125;scene.environmentIntensity=.075+daylight*.21;scene.background.copy(new T.Color(0x111a2c).lerp(new T.Color(0xdedbd3),daylight));scene.fog.color.copy(scene.background);
  const minutes=Math.floor(hour*60);
  const time=[Math.floor(minutes/60),minutes%60].map(n=>String(n).padStart(2,'0')).join(':');
  if(readout.textContent!==time)readout.textContent=time;
  dial.classList.toggle('night',elevation<0);
  dial.classList.toggle('paused',!solarRunning);
  dial.setAttribute('aria-label',time+(solarRunning?' 暂停昼夜变化':' 继续昼夜变化')+'，左右调时');
}
let clockDrag=null;
function seekHour(hour){
  solarRunning=false;
  const h=(hour%24+24)%24;
  cycleTime=hourCycle(h);
  setSun(h);
}
dial.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  clockDrag={x:e.clientX,start:solarHour,moved:false};
  dial.setPointerCapture(e.pointerId);
};
dial.onpointermove=e=>{
  if(!clockDrag||!e.isPrimary)return;
  const dx=e.clientX-clockDrag.x;
  if(Math.abs(dx)>4)clockDrag.moved=true;
  if(clockDrag.moved)seekHour(clockDrag.start+dx/12);
};
dial.onpointercancel=()=>{clockDrag=null;};
dial.onclick=e=>{
  if(!clockDrag?.moved||e.detail===0){
    solarRunning=!solarRunning;
    setSun(solarHour);
  }
  clockDrag=null;
};
dial.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();
    e.stopPropagation();
    seekHour(solarHour+(e.key==='ArrowLeft'?-.25:.25));
  }
};
setSun(solarHour);
const guestbook=createWall(scene,caseWood);
const modalOpen=()=>document.querySelector('dialog[open]');
const details=document.querySelector('dialog');
details.addEventListener('click',e=>{
  if(e.target!==details)return;
  const r=details.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)details.close();
});
let playbackSelection='';function playSection(section){if(playbackSelection===section)return;playbackSelection=section;const wanted=section==='Research'?['research']:section==='Projects'?['moomit','caobalong']:section==='Honors'?['honors']:section==='Experience'?['experience']:[];Object.entries(activeDecks).forEach(([key,deck])=>wanted.includes(key)?deck.play():deck.reset());}
document.addEventListener('visibilitychange',()=>{if(document.hidden)Object.values(activeDecks).forEach(d=>d.pause());else{const previous=playbackSelection;playbackSelection='';playSection(previous);}});
let free=false,flight=null,auto=false,elapsed=0,index=-1,level=0;
const keys={};
const exhibitKeys=['research','caobalong','moomit','honors','experience'];
function frameCase(i,instant){
  const {center,normal}=caseFor(i);
  const distance=4.2;
  const offset=Math.min(.085,36/innerHeight);
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(.50,2.42/(camera.aspect*distance),1.53/(distance*(1-2*offset)))));
  camera.setViewOffset(innerWidth,innerHeight,0,offset*innerHeight,innerWidth,innerHeight);
  const p=center.clone().addScaledVector(normal,distance);
  if(instant){camera.position.copy(p);controls.target.copy(center);flight=null;}
  else flight={p,t:center};
  controls.minDistance=1.85;
  controls.maxDistance=5.3;
  controls.maxPolarAngle=Math.PI*.62;
  controls.enabled=true;
  controls.update();
}
function go(i){
  const entering=index<0;
  index=i;
  const section=data[i][0];
  playSection(section);
  document.body.dataset.section=section;

  document.body.classList.add('viewing-exhibit');
  moduleSelect.value=exhibitKeys[i];
  syncStation();
  if(section==='Projects'){
    activeDecks.caobalong.restart();
    activeDecks.moomit.setPage(0);
  }else activeDecks[exhibitKeys[i]].restart();
  frameCase(i,entering);
  status.textContent=section+' / '+data[i][1];
}
const modeSelect=document.querySelector('#modes select');
const moduleSelect=document.querySelector('#stations select');
const syncMode=makePicker(modeSelect);
const syncStation=makePicker(moduleSelect);
const deckControls=document.querySelector('#projection-controls');
const [prev,play,next]=deckControls.querySelectorAll('button');
const counter=deckControls.querySelector('span');
const deck=()=>activeDecks[moduleSelect.value];
function refreshPlayer(){
  if(!document.body.classList.contains('viewing-exhibit'))return;
  const player=deck();
  counter.textContent=(player.page+1)+' / '+(player.count||decks[moduleSelect.value].length);
  play.classList.toggle('playing',player.playing);
  play.title=player.playing?'暂停':'播放';
  play.setAttribute('aria-label',play.title);
}
prev.onclick=()=>deck().setPage(deck().page-1);
next.onclick=()=>deck().setPage(deck().page+1);
play.onclick=()=>{if(deck().playing)deck().pause();else deck().play();refreshPlayer();};
setInterval(refreshPlayer,200);
moduleSelect.onchange=()=>{
  const i=exhibitKeys.indexOf(moduleSelect.value);
  elapsed=0;
  if(index<0||caseFor(i)!==caseFor(index))go(i);
  else index=i;
  refreshPlayer();
};
function resetMode(name){
  if(renderer.getPixelRatio()>1)renderer.setPixelRatio(1);
  document.body.dataset.mode=modeSelect.value=name;
  syncMode();
  free=name==='roam';auto=name==='tour';
  index=-1;flight=null;elapsed=0;nearbyIndex=-1;level=0;
  camera.clearViewOffset();camera.fov=48;camera.updateProjectionMatrix();
  playSection('');
  document.body.classList.remove('viewing-exhibit');
  delete document.body.dataset.section;
  delete document.body.dataset.nearbyModule;
  if(name!=='tour')deckControls.removeAttribute('aria-label');
  if(name==='idle')overview();
}
function fitWalkView(){
  camera.fov=T.MathUtils.clamp(T.MathUtils.radToDeg(2*Math.atan(.34/camera.aspect)),48,86);
  camera.updateProjectionMatrix();
}
function viewWall(){
  controls.enabled=false;
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  camera.position.set(2.05,5.75,-4.12);
  camera.lookAt(guestbook.board.position);
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(.56,.78/camera.aspect)));
  camera.updateProjectionMatrix();
}
if(guestbook)document.querySelector('#visit-wall').onclick=()=>enter('wall');
function enter(name){
  resetMode(name);
  if(name==="wall")return viewWall();
  if(auto){go(0);refreshPlayer();return;}
  if(!free)return;
  controls.enabled=false;
  fitWalkView();
  camera.position.set(-1.35,1.63,-5.48);
  camera.lookAt(4.38,1.88,-4.2);
  updateNearbyExhibit();
};
function walk(x,z){
  const next=floorAt(x,z,level);
  if(next===undefined)return;
  level=next;
  camera.position.set(x,1.63+level,z);
}
let nearbyIndex=-1;
function updateNearbyExhibit(){
 const look=new T.Vector3();camera.getWorldDirection(look);
 let nearest=null,nearestDistance=Infinity;
 if(Math.abs(level)<.01 && camera.position.x>-4.6)
 for(const screen of exhibits){
  const i=screen.userData.index;
  const toward=screen.getWorldPosition(new T.Vector3()).sub(camera.position);
  const distance=toward.length(),current=i===nearbyIndex;
   if(distance>(current?6.65:6.25)||toward.normalize().dot(look)<(current?.54:.62))continue;
   if(-toward.dot(caseFor(i).normal)<.48)continue;
  if(distance<nearestDistance){nearest=screen;nearestDistance=distance;}
 }
 nearbyIndex=nearest?.userData.index??-1;
 document.body.classList.toggle('viewing-exhibit',nearbyIndex>=0);
 if(nearbyIndex<0){delete document.body.dataset.nearbyModule;playSection('');return;}
 const key=exhibitKeys[nearbyIndex],section=data[nearbyIndex][0];
 document.body.dataset.section=section;document.body.dataset.nearbyModule=key;
 moduleSelect.value=key;deckControls.setAttribute('aria-label',names[key]+' 翻页与播放');
 playSection(section);
}

document.querySelector('#tour').onclick=()=>enter('tour');
document.querySelector('#roam').onclick=()=>enter('roam');
modeSelect.onchange=()=>enter(modeSelect.value);
function revealInterior(){
  if(!document.body.classList.contains('arrival'))return;
  document.body.classList.remove('arrival');
  if(!free||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const start=performance.now();
  const end=camera.position.clone(),fov=camera.fov;
  const begin=new T.Vector3(-4.21,1.63,-6.08);
  const screen=new T.Vector3(4.38,1.88,-4.2);
  const input=new AbortController();
  for(const type of ['pointerdown','keydown','resize','pagehide']){
    window.addEventListener(type,()=>input.abort(),{signal:input.signal});
  }
  function advance(now){
    const u=T.MathUtils.clamp((now-start)/1120,0,1);
    if(!free||input.signal.aborted){
      if(free)fitWalkView();
      input.abort();
      return;
    }
    const k=1-(1-u)**3;
    camera.position.lerpVectors(begin,end,k);
    camera.lookAt(screen);
    camera.fov=T.MathUtils.lerp(fov*.77,fov,k);
    camera.updateProjectionMatrix();
    if(u<1)requestAnimationFrame(advance);
    else input.abort();
  }
  advance(start);
}
if(new URLSearchParams(location.search).get('arrival')==='entry'){
  enter('roam');
  history.replaceState(null,'',location.pathname);
}else resetMode('idle');
let down=null;renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('pointermove',e=>{if(free&&down&&(e.buttons||e.pointerType==='touch')){const euler=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ');euler.y-=e.movementX*.004;euler.x=T.MathUtils.clamp(euler.x-e.movementY*.004,-1.3,1.3);camera.quaternion.setFromEuler(euler)}});renderer.domElement.addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<6){const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera);if(guestbook&&(modeSelect.value==='wall'||(free&&level>3.9&&camera.position.z>-7.79))&&ray.intersectObject(guestbook.board,false).length){
  down=null;guestbook.open(ray);return;
}
const hit=ray.intersectObjects(exhibits)[0];if(hit&&(auto||(free&&level===0&&camera.position.x>-4.6&&hit.distance<9))){const d=data[hit.object.userData.index];document.querySelector('#category').textContent=d[0];document.querySelector('#title').textContent=d[1];document.querySelector('#description').textContent=d[2];document.querySelector('dialog').showModal()}}down=null});document.querySelector('#close').onclick=()=>document.querySelector('dialog').close();onkeydown=e=>{if(modalOpen())return;keys[e.key.toLowerCase()]=true;if(e.key==='Escape'&&!document.querySelector('dialog').open)resetMode('idle');if(free&&e.key.startsWith('Arrow'))e.preventDefault()};onkeyup=e=>keys[e.key.toLowerCase()]=false;onblur=()=>Object.keys(keys).forEach(k=>keys[k]=false);document.querySelectorAll('[data-key]').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true};b.onpointerup=b.onpointercancel=()=>keys[b.dataset.key]=false});
let perfFrames=0,perfTime=0;let proximityElapsed=0;const clock=new T.Clock();renderer.setAnimationLoop(()=>{const rawDt=clock.getDelta();perfFrames++;perfTime+=rawDt;if(perfTime>=1){renderer.domElement.dataset.fps=String(Math.round(perfFrames/perfTime));renderer.domElement.dataset.drawCalls=String(renderer.info.render.calls);perfFrames=0;perfTime=0;}const dt=Math.min(rawDt,.05);shadowElapsed+=rawDt;if(shadowElapsed>.25){renderer.shadowMap.needsUpdate=true;shadowElapsed=0;}proximityElapsed+=rawDt;if(free&&proximityElapsed>.15){proximityElapsed=0;updateNearbyExhibit();}updateOcean(dt);updateNightSky(dt);if(solarRunning){cycleTime=(cycleTime+rawDt)%45;setSun(cycleHour(cycleTime));}if(auto&&deck().playing&&!modalOpen()){elapsed+=dt;if(elapsed>(index===0?68:(index===1||index===2)?28:index===3?18:index===4?30:7)){elapsed=0;go(({0:1,1:3,2:3,3:4,4:0})[index]??0)}}if(flight){camera.position.lerp(flight.p,1-Math.exp(-dt*3));controls.target.lerp(flight.t,1-Math.exp(-dt*3));if(camera.position.distanceTo(flight.p)<.02)flight=null}if(free&&!modalOpen()){const dir=new T.Vector3();camera.getWorldDirection(dir);dir.y=0;dir.normalize();const right=new T.Vector3().crossVectors(dir,camera.up);const v=new T.Vector3();if(keys.w||keys.arrowup)v.add(dir);if(keys.s||keys.arrowdown)v.sub(dir);if(keys.d||keys.arrowright)v.add(right);if(keys.a||keys.arrowleft)v.sub(right);v.normalize().multiplyScalar(dt*(keys.shift?5:2.7));const nx=camera.position.x+v.x,nz=camera.position.z+v.z;walk(nx,camera.position.z);walk(camera.position.x,nz);}else if(controls.enabled)controls.update();renderer.render(scene,camera)});onresize=()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);if(auto)frameCase(index,true);else if(free)fitWalkView();else if(modeSelect.value==="wall")viewWall();else overview()};
}catch(e){document.querySelector('#error').textContent='三维场景启动失败：'+e.message;status.textContent='请使用支持 WebGL 的现代浏览器'}




