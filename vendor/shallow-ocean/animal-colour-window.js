// Portfolio adaptation: recolour only animal fragments, with no full-screen SVG pass.
export function createAnimalColourWindow(THREE,target,canvas){
 const glass=document.querySelector('.portfolio-glass');
 const viewport={value:new THREE.Vector2(1,1)},buffer={value:new THREE.Vector2(1,1)},rect={value:new THREE.Vector4()},radius={value:36};
 const materials=new Set();
 function bounds(){const b=target.getBoundingClientRect(),g=glass?.getBoundingClientRect();viewport.value.set(Math.max(1,b.width),Math.max(1,b.height));const enabled=g&&getComputedStyle(glass).display!=='none';rect.value.set(enabled?g.left-b.left:-100,enabled?g.top-b.top:-100,enabled?g.width:0,enabled?g.height:0);radius.value=enabled?parseFloat(getComputedStyle(glass).borderTopLeftRadius)||36:0;}
 function updateBuffer(){buffer.value.set(Math.max(1,canvas.width),Math.max(1,canvas.height));}
 const glsl=`
 uniform vec2 uPortfolioViewport;
 uniform vec2 uPortfolioBuffer;
 uniform vec4 uPortfolioGlass;
 uniform float uPortfolioRadius;
 uniform float uPortfolioDirectColour;
 vec3 portfolioAnimalColour(vec3 colour){
  if(uPortfolioDirectColour>0.5)return colour;
  vec2 pixel=gl_FragCoord.xy/uPortfolioBuffer*uPortfolioViewport;pixel.y=uPortfolioViewport.y-pixel.y;
  vec2 q=abs(pixel-uPortfolioGlass.xy-uPortfolioGlass.zw*.5)-uPortfolioGlass.zw*.5+uPortfolioRadius;
  float distanceToGlass=length(max(q,0.))+min(max(q.x,q.y),0.)-uPortfolioRadius;
  float amount=(1.-smoothstep(-5.,5.,distanceToGlass))*step(1.,uPortfolioGlass.z);
  float gray=dot(colour,vec3(.2126,.7152,.0722));return mix(vec3(gray),colour,amount);
 }
 `;
 function apply(material){if(materials.has(material))return;materials.add(material);
  Object.assign(material.uniforms,{uPortfolioViewport:viewport,uPortfolioBuffer:buffer,uPortfolioGlass:rect,uPortfolioRadius:radius,uPortfolioDirectColour:{value:0}});
  material.fragmentShader=material.fragmentShader.replace(/void\s+main\s*\(/,glsl+'\nvoid main(').replace(/gl_FragColor\s*=\s*([^;]+);/g,'gl_FragColor = $1; gl_FragColor.rgb = portfolioAnimalColour(gl_FragColor.rgb);');
  material.needsUpdate=true;
 }
 const observer=new ResizeObserver(bounds);observer.observe(target);if(glass)observer.observe(glass);addEventListener('resize',bounds);bounds();updateBuffer();
 return{apply,updateBuffer,snapshot:()=>({materials:materials.size,rect:rect.value.toArray(),buffer:buffer.value.toArray()}),dispose(){observer.disconnect();removeEventListener('resize',bounds);materials.clear()}};
}
