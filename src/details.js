// Lokala mått i millimeter på Cellos skulptur, räknat från nackleden.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const V=(...v)=>new T.Vector3(...v), pi=Math.PI;
const mat=(color,roughness=.65,metalness=0,more={})=>new T.MeshStandardMaterial({color,roughness,metalness,...more});
const group=par=>{const g=new T.Group();par.add(g);return g;};
function part(parent,geo,m,x=0,y=0,z=0){
  const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o;
}
export function ball(par,m,x,y,z,w,h,d){
  return part(par,new T.SphereGeometry(1,8,5).scale(w,h,d),m,x,y,z);
}
export function surface(par,m,w,h,fn){
  const pos=[],uv=[],tri=[];
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
    const u=i/w,v=j/h;pos.push(...fn(u,v));uv.push(u,v);
    const k=j*(w+1)+i;
    if(i&&j)tri.push(k-w-2,k-w-1,k,k-w-2,k,k-1);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(tri);geo.computeVertexNormals();
  m.side=T.DoubleSide;
  return part(par,geo,m);
}
export function curve(par,m,pts,r,n=10,sides=5){
  const line=new T.CatmullRomCurve3(pts.map(p=>V(...p)));
  return part(par,new T.TubeGeometry(line,n,r,sides),m);
}
// Provta den främsta triangeln vid varje punkt. Följ kinden i stället för att gissa dess lutning.
function relief(mesh){
  const g=mesh.geometry,P=g.attributes.position,I=g.index.array;
  const temp=V(),ox=V().setFromMatrixPosition(mesh.skeleton.boneInverses[2].clone().invert());
  const v=Array.from({length:P.count},(_,i)=>temp.fromBufferAttribute(P,i).sub(ox).applyAxisAngle(V(0,1,0),-.4).multiplyScalar(1000).clone());
  const map=new Float32Array(321*321);
  for(let i=0;i<I.length;i+=3){
    const a=v[I[i]],b=v[I[i+1]],c=v[I[i+2]];
    if(a.y<10||a.z<0)continue;
    const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y,det=dx*ey-dy*ex;
    if(Math.abs(det)<.0001)continue;
    const x0=Math.ceil(Math.min(a.x,b.x,c.x)),x1=Math.max(a.x,b.x,c.x);
    const y0=Math.ceil(Math.min(a.y,b.y,c.y)),y1=Math.max(a.y,b.y,c.y);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const s=((x-a.x)*ey-(y-a.y)*ex)/det,t=(dx*(y-a.y)-dy*(x-a.x))/det;
      if(s<0||t<0||s+t>1)continue;
      const k=x+160+y*321;map[k]=Math.max(map[k],a.z+s*(b.z-a.z)+t*(c.z-a.z));
    }
  }
  return (x,y)=>{
    const i=Math.floor(x),j=Math.floor(y),k=i+160+j*321,dx=x-i,dy=y-j;
    return (1-dy)*((1-dx)*map[k]+dx*map[k+1])+dy*((1-dx)*map[k+321]+dx*map[k+322]);
  };
}
export function tufts(parent,paths,seed,count=3,tint=null){
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const geos=[];
  for(const path of paths){
    for(let j=0;j<count;j++){
      const strand=new T.CatmullRomCurve3(path.map(([x,y,z],i)=>V(x+(j-count*.5)*1.7+rand()*2,y+rand()*3,z+rand()*3)));
      const w=j===0?3.92:.38+rand()*1.28;
      const g=new T.TubeGeometry(strand,9,w,4,false);
      const col=new T.Color().setHSL(.044+rand()*.026,.41+rand()*.23,.087+.117*rand());
      if(tint)col.copy(tint).multiplyScalar(.53+rand()*1.25);
      const a=g.attributes.position,colors=[];
      for(let k=0;k<a.count;k++){
        const f=Math.floor(k/5)/9,point=strand.getPointAt(f),q=V().fromBufferAttribute(a,k);
        q.lerp(point,f**1.8*.996);a.setXYZ(k,q.x,q.y,q.z);
        const lum=.5+Math.sin(pi*f)*.48;colors.push(col.r*lum,col.g*lum,col.b*lum);
      }
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));geos.push(g);
    }
  }
  const mesh=part(parent,mergeGeometries(geos),mat(0xffffff,.53,0,{vertexColors:true}));
  mesh.userData.solo=true;return mesh;
}

export function craftFace(head,mesh,o=null){
  const root=group(head);root.scale.setScalar(.001);root.rotation.y=.4;
  const z=o?o.depth:relief(mesh),eyes=[],lids=[],brows=[];
  const lid=mat(0xb87558),light=mat(0xcf8e70),shade=mat(0x743c30),lash=mat(0x321f19),brow=mat(0x46241b);
  const eye=mat(0xcab5a5,.32),iris=mat(o?.eye??0x724728,.19),pupil=mat(0x150e0b,.22),glint=mat(0xffffff,.2,0,{emissive:0x958570});
  if(o){
    root.scale.setScalar(1);root.rotation.y=0;
    lid.color.copy(o.skin).multiplyScalar(.81);light.color.copy(o.skin);
    brow.color.copy(o.brow).multiplyScalar(.55);
  }
  for(const sign of [-1,1]){
    const x0=sign*(o?.spacing??34)+.9,y0=156.5,depth=z(x0,y0);
    const node=group(root);node.position.set(x0,y0,depth);lids.push(node);
    const coord=(u,v)=>{
      const s=u*2-1,w=Math.max(0,1-s*s),x=s*16;
      const y=s*sign*1.6+(v-.43)*Math.pow(w,.74)*11.9;
      const d=z(x0+x,y0+y)-depth;
      return [x,y,d+1.6+w*(5.3-2.25*(v*2-1)**2)];
    };
    surface(node,eye,22,6,coord);
    for(const upper of [0,1]){
      const arc=k=>Array.from({length:11},(_,i)=>{
        const [x,y,d]=coord(i*.1,upper);
        return [x,y+k*(1-(i/5-1)**2),d+.4+(upper?.8:0)];
      });
      curve(node,upper?lash:shade,arc(0),upper?.88:.51,16);
      curve(node,upper?lid:light,arc(upper?2.05:-1.6),1.43,16);
      if(upper)curve(node,shade,arc(4),.48,15);
    }
    const irisNode=group(node);
    irisNode.rotation.y=sign*.088;
    eyes.push(irisNode);
    ball(irisNode,pupil,0,0,6.45,6.83,6.39,1.31);
    ball(irisNode,iris,0,0,7.36,5.62,5.48,.96);
    ball(irisNode,pupil,0,.2,8.06,3.34,3.54,.7);
    ball(irisNode,glint,-1.85,1.84,8.87,1.05,1.05,.47);
    ball(irisNode,glint,2.3,-1.83,8.45,.39,.39,.32);
    const browNode=group(root);brows.push(browNode);
    const arc=(f,v)=>{
      const x=sign*(13+47*f)+1;
      const y=172+8.1*Math.sin(f*2.35)-4.5*f**4+(v-.5)*6.7*(1-f**3);
      return [x,y,z(x,y)+1.4];
    };
    surface(browNode,brow,24,3,arc);
    for(let j=0;j<(o?6:20);j++){
      const f=j/(o?7:21);
      curve(browNode,j%2?lash:brow,[arc(f,-.03),arc(f+.03,.46),arc(f+.06,1.11)],.42,3,3);
    }
    const nx=sign*8+1,ny=108.8;
    ball(root,shade,nx,ny,z(nx,ny)+.6,3.35,1.3,1.05).rotation.z=sign*.36;
    const ear=group(root);ear.position.set(sign*84,132,3);ear.rotation.y=sign*.82;
    ball(ear,lid,0,0,0,13,23,9);
    ball(ear,shade,sign*1,2,7,8,14,3);
    curve(ear,light,[[0,-16,4],[sign*9,-3,6],[sign*11,14,4],[0,21,5],[-sign*7,13,6]],2.6,16);
    curve(ear,lid,[[0,-9,9],[sign*3,2,11],[-sign*2,8,10]],2.9,9);
  }
  const lips=group(root);
  for(const top of [true,false]){
    surface(lips,mat(top?0x985444:0xb76c5b,.5),32,6,(u,v)=>{
      const k=u*2-1,w=Math.max(0,1-k*k),x=1.6+22.1*k;
      const y=90+1.8*k*k+.65*Math.cos(k*6)+.76*k+(top?1:-1)*v*w*(top?4.7+1.1*Math.sin(Math.abs(k)*8):5.7);
      return [x,y,z(x,y)+w*(1.64+2.35*Math.sin(v*pi))+.26];
    });
  }
  curve(lips,mat(0x47231f),Array.from({length:19},(_,i)=>{
    const k=i/9-1,x=1.6+k*22.4,y=90+1.8*k*k+.65*Math.cos(k*6)+.76*k;
    return [x,y,z(x,y)+2.16-1.42*k*k];
  }),.78,23);
  if(o)return {face:root,lids,brows,lips,eyes};
  const band=mat(0x871921,.81),border=mat(0xc54b36,.64);
  const wrap=(u,v)=>{
    const a=(u-.5)*2*pi,x=Math.sin(a),s=Math.cos(a);
    const r=1+.009*Math.sin(v*13+a*4)+.007*Math.sin(a*7);
    return [x*108*r,194+v*28+6*x+3*Math.sin(a*3+v),s*(s>0?134:118)*r+3];
  };
  surface(root,band,72,8,wrap);
  for(const v of [.07,.91])curve(root,border,Array.from({length:41},(_,j)=>wrap(j/40,v)),1.18,68);
  const paths=[
    [[19,292,109],[0,270,131],[-11,237,144],[1,212,143]],
    [[-16,293,118],[-52,272,130],[-47,239,142],[-62,212,127]],
    [[-18,284,122],[-36,253,141],[-29,231,141],[-21,219,141]],
    [[28,276,116],[63,254,128],[65,220,122],[59,190,118]],
    [[34,282,104],[74,272,103],[90,244,99],[107,235,77]],
    [[7,297,100],[36,270,136],[33,237,147],[45,211,137]]
  ];
  for(const sign of [-1,1]){
    const add=points=>paths.push(points.map(([x,y,z])=>[x*sign,y,z]));
    add([[1,278,67],[41,304,58],[80,277,49],[108,254,34]]);
    add([[28,285,75],[66,294,68],[85,255,86],[113,234,64]]);
    add([[63,248,98],[85,222,90],[91,191,82],[84,154,65]]);
    add([[81,203,79],[89,170,59],[82,132,58],[91,118,46]]);
    add([[77,190,14],[107,158,-6],[101,95,-30],[117,72,-47]]);
    add([[84,165,-51],[94,119,-55],[87,78,-71],[100,39,-78]]);
    add([[59,113,-66],[73,79,-67],[71,57,-86],[79,8,-89]]);
    add([[61,243,-83],[84,175,-79],[68,110,-114],[91,69,-124]]);
    add([[26,294,-19],[54,269,-91],[66,215,-119],[81,170,-125]]);
  }
  for(const path of paths)for(const p of path){p[1]-=Math.max(0,p[1]-203)*.116;p[2]*=.974;}
  const locks=tufts(root,paths,482);
  const hair=(time,run,look,state)=>{
    locks.rotation.x=.006*Math.sin(time*2.5)+run*.031*Math.sin(time*9.5);
    locks.rotation.z=(.009+.021*run)*Math.sin(time*3.1);
    for(const e of eyes)e.position.x=look*3;
    brows.forEach((g,i)=>g.position.y=(state==='hurt'?-1.8:0)+.56*Math.sin(time*1.3+i));
    if(state==='sleep')lids.forEach(l=>l.scale.y=.035);
  };
  return {eyes,lids,hair,lips,face:root};
}
let oak;
export function tailor(B,lL,lR,sh,sword){
  const gold=mat(0xd09951,.36,.78),bronze=mat(0x744c2a,.51,.68),hide=mat(0x482519,.65);
  const yarn=mat(0xbc9061),wool=mat(0x303d50,.94),thread=mat(0x677589,.89);
  const band=(parent,m,y,h,rx,rz,fold=0)=>{
    const path=(u,v)=>{
      const a=u*2*pi,r=1+fold*(.021*Math.sin(a*7)+.018*Math.cos(v*14+a*3));
      return [Math.sin(a)*rx*r,y+h*v+fold*.002*Math.cos(a*4),Math.cos(a)*rz*r];
    };
    return surface(parent,m,36,fold?7:1,path);
  };
  const scarf=(u,v)=>{
    const a=u*2*pi,c=Math.cos(a),r=.159-.072*v+.009*Math.sin(16*v+2*Math.sin(a*3))+.004*Math.sin(9*a);
    return [Math.sin(a)*r*1.31,.36+.119*v-.045*c*c*(1-v)+.014*Math.sin(a*2+v*2),-.024+c*r*1.07];
  };
  surface(B.torso,wool,54,23,scarf);
  for(const v of [.04,.10,.9])curve(B.torso,v<.1?yarn:thread,Array.from({length:45},(_,i)=>scarf(i/44,v)),.0023,54);
  for(const arm of [B.armL,B.armR]){
    const side=arm===B.armL?-1:1;
    const cap=(u,v)=>{
      const t=u*2*pi,f=.001+1.75*v,r=.108*Math.sin(f);
      return [side*.016+r*Math.sin(t),.083*Math.cos(f)-.034*v+.01*v*Math.cos(2*t),r*Math.cos(t)];
    };
    surface(arm,hide,32,9,cap);
    for(const v of [.74,.92,1])curve(arm,v===1?bronze:yarn,Array.from({length:33},(_,i)=>cap(i/32,v)),v===1?.006:.0016,40);
    for(const u of [.04,.24,.46,.66,.85])ball(arm,gold,...cap(u,.836),.006,.006,.006);
    band(arm,wool,-.108,.06,.073,.075,1);band(arm,yarn,-.104,.004,.075,.077);
  }
  band(B.torso,hide,-.04,.071,.202,.16,1);
  for(const y of [-.033,.021])band(B.torso,bronze,y,.005,.204,.163);
  const buckle=(parent,x,y,z,w)=>{
    curve(parent,gold,[[-1,-.7],[-1,.7],[1,.7],[1,-.7],[-1,-.7]].map(([i,j])=>[x+i*w,y+j*w,z]),.145*w,16);
    curve(parent,bronze,[[x-w,y,z],[x,y,z+w*.15],[x+w*.98,y,z]],.12*w,4);
  };
  buckle(B.torso,0,0,.167,.043);
  for(const side of [-1,1])for(let i=0;i<5;i++){
    const a=side*(.4+i*.22);ball(B.torso,gold,.205*Math.sin(a),-.005,.164*Math.cos(a),.005,.005,.005);
  }
  for(const {knee} of [lL,lR]){
    band(knee,hide,-.167,.029,.093,.092,1);
    band(knee,hide,-.342,.03,.072,.072,1);
    buckle(knee,0,-.151,.095,.019);
    for(const s of [-1,1])curve(knee,bronze,[[s*.064,-.17,.064],[s*.049,-.27,.056],[s*.041,-.34,.058]],.002);
  }
  sword.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial){o.material.roughness=.29;o.material.metalness=.73;}});
  const face=sh.children[0],oakM=face.children[0].material;
  if(!oak){
    const load=name=>new T.TextureLoader().load('art/rough_wood-'+name+'.jpg');
    oak={map:load('Diffuse'),normalMap:load('nor_gl'),roughnessMap:load('arm')};
    oak.map.colorSpace=T.SRGBColorSpace;
  }
  Object.assign(oakM,oak);oakM.color.set(0xffc28a);oakM.normalScale.set(.66,.66);
  for(const o of face.children)if(o.material!==oakM&&o.geometry.type!=='BoxGeometry'){
    o.material.metalness=.77;o.material.roughness=.51;
  }
  for(const r of [.107,.294,.307])part(face,new T.TorusGeometry(r,.003,5,50),r===.307?bronze:gold,0,0,.02);
  for(let j=0;j<12;j++){
    const pt=(a,r)=>[r*Math.sin(a),r*Math.cos(a),.022];
    const a=j*pi/6;
    curve(face,bronze,[pt(a-.17,.11),pt(a,.14),pt(a+.17,.11)],.003,7);
  }
}
