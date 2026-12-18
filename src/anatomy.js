// Kroppens tvärsnitt anges från nedersta punkten till översta. Geometrin delas mellan lika stora leder.
import * as T from 'three';
import {portrait} from './surfaces.js';
const cache=new Map();
export function form(w,h,d,profile=[.48,.8,.93,.97,1,.96,.78,.47],grain=.022){
  const key=[w,h,d,...profile,grain].join('/');
  if(cache.has(key))return cache.get(key);
  const g=new T.SphereGeometry(1,24,18),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),t=(y+1)*.5*(profile.length-1);
    const k=Math.min(Math.floor(t),profile.length-2),a=t-k;
    const r=(profile[k]*(1-a)+profile[k+1]*a)*(.59+grain*Math.sin(13*y+5*x)*Math.cos(8*z+3*y));
    const s=v=>Math.sign(v)*Math.pow(Math.abs(v),.83);
    p.setXYZ(i,s(x)*w*r,y*h*.546,s(z)*d*r);
  }
  g.computeVertexNormals();cache.set(key,g);return g;
}
// Ett enda nät för hela pälsen. Hårens läge följer ytans punkter i modellrummet.
export function fleece(mesh,n=450,length=.07){
  const g=mesh.geometry,p=g.attributes.position;
  const pos=[],col=[],nor=[],v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),normal=new T.Vector3();
  let seed=127;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let j=0;j<n;j++){
    const i=Math.floor(rand()*(g.index?.count||p.count)/3)*3;
    const read=(out,s)=>out.fromBufferAttribute(p,g.index?g.index.getX(i+s):i+s);
    read(a,0);read(b,1);read(c,2);T.Triangle.getNormal(a,b,c,normal);
    v.copy(a).lerp(b,rand()).lerp(c,rand()*.78);
    const len=length*(.38+rand()*.7),w=len*.108;
    const m=.65+rand()*.66;
    for(const s of [-1,1,0]){
      const tip=s===0;
      pos.push(v.x+normal.x*(tip?len*.56:0)+s*w,v.y-(tip?len:0),v.z+normal.z*(tip?len*.56:0)-s*w);
      nor.push(...normal.toArray());
      col.push(...mesh.material.color.clone().multiplyScalar(m*(tip?1.39:.64)).toArray());
    }
  }
  const geo=new T.BufferGeometry();
  for(const [k,ar] of [['position',pos],['color',col],['normal',nor]])geo.setAttribute(k,new T.Float32BufferAttribute(ar,3));
  const coat=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.96}));
  coat.userData.solo=true;mesh.add(coat);
  return coat;
}
export function finishCreature(m,kind){
  const root=m.root||m;
  if(!root.traverse)return;
  const materials=new Map();
  root.traverse(o=>{
    if(!o.isMesh||o.isSkinnedMesh||!o.material?.isMeshStandardMaterial)return;
    const g=o.geometry,q=g.parameters;
    if(g.type==='BoxGeometry'&&Math.min(q.width,q.height,q.depth)>.06)o.geometry=form(q.width,q.height,q.depth);
    if(g.type==='CylinderGeometry'&&q.height>q.radiusTop*1.35&&q.radiusTop>.16&&q.radiusBottom>.16)
      o.geometry=form(q.radiusTop*2,q.height,q.radiusBottom*2,[.68,.97,.94,.79,.92,1,.93,.68]);
    const old=o.material;
    if(old.map||old.vertexColors||old.transparent||old.emissive.getHex()>0)return;
    if(!materials.has(old)){
      const mat=portrait(old,kind==='ice'?5:10);
      if(kind==='brass'){mat.metalness=.69;mat.roughness=.38;}
      if(kind==='shell'){mat.roughness=.31;mat.metalness=.16;}
      if(kind==='ice')mat.roughness=.46;
      materials.set(old,mat);
    }
    if(kind==='wolf'&&g.type==='BoxGeometry'&&q.width>.44)fleece(o,550,.115);
  });
}
