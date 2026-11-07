import './paper-texture.css';
document.documentElement.dataset.paperTexture='enabled';
const credit=document.createElement('a');credit.href='https://github.com/paper-design/shaders';credit.target='_blank';credit.rel='noopener';
const icon=document.querySelector('.source-credit svg')?.cloneNode(true);if(icon)credit.append(icon);
const label=document.createElement('span');label.textContent='纸张来自：Paper Texture';credit.append(label);document.querySelector('.source-credit')?.append(credit);
let texturePromise;
async function makeTexture(){
 if(texturePromise)return texturePromise;
 texturePromise=(async()=>{
  const lib=await import('@paper-design/shaders');
  const noise=lib.getShaderNoiseTexture();if(noise&&!noise.complete)await noise.decode();
  const host=document.createElement('div');Object.assign(host.style,{position:'fixed',left:'0',top:'0',width:'768px',height:'768px',opacity:'0',pointerEvents:'none'});document.body.append(host);
  let shader;
  try{
   shader=new lib.ShaderMount(host,lib.paperTextureFragmentShader,{
    u_fit:2,u_scale:1,u_rotation:0,u_originX:.5,u_originY:.5,u_offsetX:0,u_offsetY:0,u_worldWidth:0,u_worldHeight:0,
    u_imageAspectRatio:1,u_colorBack:[1,1,1,1],u_colorPaper:[1,.995,.98,1],u_colorShadow:[.32,.31,.28,1],u_isImage:false,u_blending:0,u_distortion:0,u_clip:false,u_angle:300,u_seed:4,
    u_roughness:.52,u_roughnessSize:.3,u_roughnessRows:0,u_fiber:.78,u_fiberSize:.32,u_folds:.05,u_foldSizeX:1,u_foldSizeY:1,u_foldOffsetX:0,u_foldOffsetY:0,u_wrinkles:.04,u_wrinkleSize:.5,u_crumples:0,u_crumpleCount:6,u_drops:.025,u_noiseTexture:noise
   },{preserveDrawingBuffer:true,alpha:true},0,0,1,768*768);
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   const url=shader.canvasElement.toDataURL('image/png');document.documentElement.style.setProperty('--paper-texture',`url("${url}")`);
   document.documentElement.dataset.textureReady='true';
  }finally{shader?.dispose();host.remove();}
 })().catch(error=>{texturePromise=null;throw error;});
 return texturePromise;
}
makeTexture().catch(error=>console.warn('Paper texture unavailable:',error));
