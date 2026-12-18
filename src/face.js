import * as narration from './voices.js';
// Ansiktsprofil i millimeter. Samma djupfunktion placerar ögonlock och mun på huden.
import * as T from 'three';
import { craftFace, surface, ball, curve, tufts } from './details.js';
import { portrait } from './surfaces.js';
const pi=Math.PI;
const gauss=(v,w)=>Math.exp(-((v/w)**2));
const cloth=color=>new T.MeshStandardMaterial({color,roughness:.89});
export function face(head,M,o){
  const hood=o.hairStyle==='hood',long=o.hairStyle==='long',bald=o.hairStyle==='bald';
  const id=o.id||'',mar=id==='maren',ly=id==='lyra',child=o.scale<.8;
  const seed=[...id].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,73);
  const a=(seed%13)/13,b=(seed%17)/17;
  const elder=!!o.beard||['edda','rhea','ysolde'].includes(id);
  const spacing=mar?33:ly?31.5:31+5*b;
  const jaw=mar?.89:ly?.72:o.beard?1.07:.7+.27*a;
  const node=new T.Group();head.add(node);
  node.scale.set(.00133*(mar?.994:.948+b*.07),.00131*(child?.96:1),.00134);
  node.position.set(0,-.013,.003);
  const width=y=>{
    const f=(y-158)/118;
    return (87+4*b)*Math.sqrt(Math.max(.0001,1-f*f))*(1-(1-jaw)*gauss(y-65,47));
  };
  const dom=(x,y)=>Math.sqrt(Math.max(.0001,1-(x/width(y))**2));
  function depth(x,y){
    const t=(y-158)/118,h=Math.abs(x);
    const cheek=gauss(h-47,24)*gauss(y-132,20)*9;
    const orbit=gauss(h-spacing,23)*(gauss(y-176,11)*5-gauss(y-157,12)*7);
    const tip=(mar?15:ly?24:16+9*a)*(gauss(x,10)*gauss(y-115,10)+.67*gauss(x,8)*gauss(y-136,26));
    const nose=tip+gauss(h-9,6)*gauss(y-110,6)*8;
    const muzzle=gauss(x,27)*gauss(y-89,18)*9;
    return -3+100*Math.sqrt(Math.max(.0001,1-t*t))*dom(x,y)+gauss(y-45,49)*54+cheek+orbit+nose+muzzle;
  }
  const skin=portrait(M.skin,.036);
  skin.roughness=.63;
  const profile=(u,v)=>{
    const y=40+236*v,t=2*pi*(u-.5),x=Math.sin(t)*width(y);
    const z=Math.cos(t)>0?depth(x,y):(-3+gauss(y-45,49)*54+98*Math.cos(t)*Math.sin(pi*v)**.47);
    return [x,y,z];
  };
  surface(node,skin,mar||ly?100:52,mar||ly?68:38,profile);
  const {face:detail,lids,brows,lips,eyes}=craftFace(node,null,{skin:skin.color,brow:M.hair.color,depth,spacing,eye:mar?0x43532e:ly?0x274159:0x725335});
  for(const s of [-1,1]){
    ball(node,skin,s*86,136,-2,14,26,12);
    curve(node,skin,[[s*86,154,7],[s*93,151,8],[s*93,128,10],[s*88,121,7]],3.4);
    if(elder)for(let j=0;j<3;j++){
      const pts=Array.from({length:8},(_,i)=>{
        const x=s*(37+i*4),y=144-3*j-4*Math.sin(i*.48);
        return [x,y,depth(x,y)+.58];
      });
      curve(detail,cloth(M.skin.color.clone().multiplyScalar(.69)),pts,.64,9);
    }
  }
  if(mar){
    const freckles=cloth(0x9a5640);
    for(let i=0;i<38;i++){
      const x=Math.sin(i*37)*55,y=121+8*Math.cos(i*23)+x*x*.004;
      ball(detail,freckles,x,y,depth(x,y)+.41,.84,.64,.64);
    }
  }
  if(!bald){
    ball(node,M.hair,0,193,-25,99,96,98);
    const cap=(u,v)=>{
      const t=2*pi*u,a=v*(1.17+.73*(1-Math.cos(t))+.08*Math.sin(5*t+b)+.05*Math.sin(11*t));
      return [98*Math.sin(a)*Math.sin(t),176+117*Math.cos(a),109*Math.sin(a)*Math.cos(t)-4];
    };
    surface(node,M.hair,60,21,cap);
    const paths=[];
    for(const s of [-1,1]){
      const push=p=>paths.push(p.map(([x,y,z])=>[x*s,y,z]));
      const length=long?-31:hood?32:121;
      ball(node,M.hair,s*84,(length+226)/2,-16,24,(237-length)/2,73);
      for(let j=0;j<14;j++){
        const f=j/14,dx=j%4*3;
        push([[-s*(mar?24:8),265,79-f*13],[48+f*38,252-f*20,94-f*37],[78+dx,204+f*16,70-f*52],[89+dx,165,65-f*92],[83+dx,length+64+f*21,54-f*110],[101-dx,length+j%5*11,62-f*126]]);
      }
      if(long)ball(node,M.hair,s*53,97,-63,54,152,52);
    }
    if(mar||ly)for(const s of [-1,1])for(let i=0;i<11;i++){
      const d=i*2;
      paths.push([[-23,264+d,49],[s*31,267-d,81],[s*(72-d*.52),226-d,89],[s*(78+d*.5),181-d,73],[s*87,129-d*2,64],[s*(68+d),67-2*d,72]]);
    }
    for(let i=0;i<39;i++){
      const n=(i-19)/83;
      paths.push(Array.from({length:8},(_,j)=>{
        const v=j/7;
        const p=cap(n+.028*Math.sin(v*3+i*.06),.06+.99*v);
        p[1]+=3;p[2]+=3;
        return p;
      }));
    }
    const strands=tufts(detail,paths,seed,mar||ly?4:2,M.hair.color);
    strands.userData.solo=true;
    if(o.hairStyle==='bun')ball(node,M.hair,0,211,-114,59,57,51);
  }
  const gold=cloth(0xd0a361);gold.metalness=.64;gold.roughness=.38;
  if(hood){
    const drape=portrait(cloth(o.hood||o.top),.033);
    ball(node,drape,0,139,-91,145,192,83);
    const veil=(u,v)=>{
      const t=(u-.5)*pi*1.12,c=Math.cos(t),d=1+.09*Math.sin(t*7+v)*v;
      return [Math.sin(t)*(136+v*42)*d,152+c*180-v*(140+Math.abs(Math.sin(t))*33),110-v*265-38*(1-c)];
    };
    surface(node,drape,42,19,veil);
    for(const v of [.005,.045])curve(node,gold,Array.from({length:31},(_,i)=>veil(i/30,v)),2,42);
    for(const s of [-1,1]){
      const side=(u,v)=>{
        const t=u*pi;
        return [s*(98+52*Math.sin(t)+v*38+5*Math.sin(t*7+v)),183-237*v+13*Math.cos(t),-28+110*Math.cos(t)];
      };
      surface(node,drape,28,12,side);
      curve(node,gold,[side(0,0),side(0,.5),side(0,1)],2);
    }
  }
  for(const s of [-1,1])if(ly||mar)ball(detail,gold,s*90,111,14,4,8,4);
  return (time,pose,talk,dist=0,look=0)=>{
    detail.visible=dist<15||talk||pose==='hurt'||pose==='lie';
    if(!detail.visible)return;
    const shut=pose==='lie'||(time+2*a)%3.8<.12;
    lids.forEach(g=>g.scale.y=shut?.05:pose==='hurt'?.65:1);
    eyes.forEach(g=>g.position.x=look*2);
    brows.forEach((g,i)=>g.rotation.z=(i?1:-1)*(pose==='hurt'?-.042:talk?.019*Math.cos(time*7):0));
    const open=narration.mouth(id)??(talk?.5+.5*Math.sin(time*23):0);
    lips.scale.y=1+.35*open;lips.position.y=-32*open;
  };
}

export function mantle(parent,M,o,w){
  const hood=o.hairStyle==='hood',mar=o.id==='maren';
  const trim=cloth(hood?0xc7a569:0xc29870),coat=portrait(cloth(hood?o.hood:mar?0x684232:o.shawl||o.top||0x624533),39);
  const path=(u,v)=>{
    const a=pi*2*u,t=Math.cos(a),r=(.098+(.236+(hood?.014:0))*v)*(1+.036*Math.cos(a*11+v)+.018*Math.cos(v*17-a*6));
    return [Math.sin(a)*r*w,.674-.146*v-.125*v*t*t+.022*Math.cos(a*3+v)+.007*Math.sin(a*11+v*3),r*t*.739];
  };
  surface(parent,coat,54,17,path);
  for(const v of [.042,.89,.965])curve(parent,trim,Array.from({length:55},(_,i)=>path(i/54,v)),v===.89?.002:.004,60);
  ball(parent,trim,0,.51,.196*w,.036,.042,.016);
  ball(parent,M.extra,0,.51,.212*w,.022,.028,.011);
  if(hood||mar)for(const s of [-1,1])curve(parent,trim,[[0,.506,.212*w],[.096*s,.399,.18*w],[s*.153,.17,.138*w],[s*.148,.065,.132*w]],.004);
}
