import * as T from 'three';
import glyphs from './inscription.json';
import {assetUrl} from '../shared/asset-url.js';

export function finishWall(board,caseWood) {
  const loader=new T.TextureLoader();
  function surface(asset,tint,repeat){
    const load=s=>{
      const t=loader.load(assetUrl('materials/'+asset+'/'+asset+'_1K-JPG_'+s+'.jpg'));
      t.wrapS=t.wrapT=T.RepeatWrapping;
      t.repeat.set(...repeat);
      t.anisotropy=4;
      return t;
    };
    const map=load('Color');
    map.colorSpace=T.SRGBColorSpace;
    return new T.MeshStandardMaterial({color:tint,map,normalMap:load('NormalGL'),
      normalScale:new T.Vector2(.42,.42),roughness:.87});
  }
  const stone=surface('Concrete034',0xead9bc,[1.8,1.38]);
  const recess=new T.MeshStandardMaterial({color:0x382620,roughness:.8});
  function place(geo,material,x,y,z){
    const part=new T.Mesh(geo,material);
    part.position.set(x,y,z);part.receiveShadow=true;
    board.add(part);
    return part;
  }
  const box=(m,w,h,d,x,y,z)=>place(new T.BoxGeometry(w,h,d),m,x,y,z);
  box(recess,4.78,3.26,.024,0,-.05,-.064);
  box(stone,4.56,2.34,.05,0,-.168,-.025);
  // Cut through the thin facing into a darker backing.
  const panel=new T.Shape();
  panel.moveTo(-2.28,1.002);panel.lineTo(-2.28,1.46);
  panel.lineTo(2.28,1.46);panel.lineTo(2.28,1.002);panel.closePath();
  const islands=[];
  glyphs.forEach((commands,i)=>{
    const path=new T.ShapePath();
    const x=u=>(i-1)*.39+(u-.5)*.32;
    const y=v=>1.22+(v-.37)*.32;
    for(const [cmd,a,b,c,d] of commands){
      if(cmd==='M')path.moveTo(x(a),y(b));
      if(cmd==='L')path.lineTo(x(a),y(b));
      if(cmd==='Q')path.quadraticCurveTo(x(a),y(b),x(c),y(d));
      if(cmd==='Z')path.currentPath.closePath();
    }
    // Nested counters (回 in 墙) alternate between stone and recess at every depth.
    const loops=path.subPaths.map(p=>p.getPoints(6))
      .sort((a,b)=>Math.abs(T.ShapeUtils.area(b))-Math.abs(T.ShapeUtils.area(a)));
    const parents=[];
    for(const points of loops){
      const parent=parents.find(loop=>contains(loop.points,points[0]));
      const surface=parent ? parent.surface : panel;
      if(surface){
        surface.holes.push(new T.Path(points));
        parents.unshift({points,surface:null});
      }else{
        const island=new T.Shape(points);
        islands.push(island);
        parents.unshift({points,surface:island});
      }
    }
  });
  const slab=new T.ExtrudeGeometry([panel,...islands],{depth:.017,bevelEnabled:false,curveSegments:6});
  const pos=slab.attributes.position,uv=slab.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/4.56+.5,(pos.getY(i)+1.338)/2.34);
  place(slab,[stone,recess],0,0,-.017);
  box(recess,4.56,.458,.03,0,1.231,-.034);
  // Keep the grain running along each rail, including the two upright boards.
  function rail(length,height,depth,x,y,offset){
    const part=box(caseWood,length,height,depth,x,y,depth/2-.052);
    const {uv,normal}=part.geometry.attributes;
    for(let i=0;i<uv.count;i++){
      const w=normal.getX(i)?depth:length;
      const h=normal.getY(i)?depth:height;
      uv.setXY(i,uv.getX(i)*w/3.8,offset+uv.getY(i)*h/2.2);
    }
    part.castShadow=true;
    return part;
  }
  rail(4.78,.105,.25,0,1.5275,.32);
  for(const side of [-1,1]){
    rail(2.825,.098,.25,side*2.341,.0625,.55+side*.15).rotation.z=Math.PI/2;
  }
  rail(4.78,.33,.25,0,-1.515,.08);
}

function contains(points,p){
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const a=points[i],b=points[j];
    if((a.y>p.y)!==(b.y>p.y) && p.x<a.x+(b.x-a.x)*(p.y-a.y)/(b.y-a.y))inside=!inside;
  }
  return inside;
}
