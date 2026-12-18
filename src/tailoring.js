// Snitt längs höjden ger plaggen en egen silhuett, rynkorna följer sömmarna.
import * as T from 'three';
import {surface,curve,ball} from './details.js';
import {portrait} from './surfaces.js';
const tau=2*Math.PI;
export function clothes(torso,hips,M,o,w,seed){
  const child=o.scale<.8||o.id==='maren',smith=o.id==='vane',robe=o.robe;
  const gold=new T.MeshStandardMaterial({color:0xb28b51,metalness:.71,roughness:.36});
  const edging=new T.MeshStandardMaterial({color:o.id==='lyra'?0xaabdd0:0xc39c73});
  const stitch=(par,fn,v,r,material)=>curve(par,material,Array.from({length:45},(_,i)=>fn(i/44,v)),r,52,5);
  for(const key of ['top','extra','boots','bottom'])portrait(M[key],27);
  const design=(seed%13)/13;
  const top=(u,v)=>{
    const a=tau*u,waist=.181+.017*design;
    const r=(waist+(smith?.081:child?.026:.048)*Math.sin(v*Math.PI*.72)+.011*Math.cos(a*8+v*3)+.007*Math.sin(v*41+Math.sin(a*4+v*3)*2)*Math.sin(v*Math.PI))*(1-.38*Math.max(0,(v-.84)/.16));
    return [w*Math.sin(a)*r,.014+v*.551,.73*r*Math.cos(a)];
  };
  surface(torso,M.top,48,30,top);
  const skirt=(u,v)=>{
    const a=tau*u,l=robe?.81:.217+design*.078;
    const r=.209+v*(robe?.152:.057)+v*(.019*Math.sin(a*13+2*v)+.009*Math.sin(a*23+v));
    return [w*Math.sin(a)*r,.04-l*v+.012*v*Math.sin(6*a),r*.747*Math.cos(a)];
  };
  surface(hips,M.top,66,14,skirt);
  stitch(hips,skirt,.95,.006,M.extra);stitch(hips,skirt,.902,.0024,edging);
  const band=(u,v)=>[.232*w*Math.sin(tau*u),.011+.078*v+.019*Math.cos(tau*u),.17*Math.cos(tau*u)];
  surface(torso,M.extra,38,5,band);
  for(const v of [.05,.96])stitch(torso,band,v,.0035,edging);
  for(let i=0;i<13;i++)ball(torso,gold,...band((i-6)*.034,.5),.006,.006,.006);
  const clasp=new T.Mesh(new T.TorusGeometry(.031,.005,7,18),gold);
  clasp.position.set(0,.071,.175);clasp.scale.x=1.38;torso.add(clasp);
  if(!robe&&!child){
    const sash=(u,v)=>{const a=.61-u*1.14+(v-.5)*.24;return [w*.247*Math.sin(a),.52-.414*u,.192*Math.cos(a)];};
    surface(torso,M.extra,19,4,sash);
    for(const v of [.04,.96])curve(torso,edging,Array.from({length:12},(_,i)=>sash(i/11,v)),.0025,18);
  }
}
export function armForm(g,elbow,side,M,o,w){
  const sleeve=(u,v)=>{
    const a=tau*u,r=(.066+.038*Math.sin(Math.PI*v)**.62+.006*Math.cos(v*29+a*2)+.004*Math.sin(7*a+v*4))*w;
    return [r*Math.sin(a)+side*.012,.025-.32*v,r*Math.cos(a)];
  };
  surface(g,M.top,22,17,sleeve);
  for(const v of [.82,.96])curve(g,M.extra,Array.from({length:24},(_,j)=>sleeve(j/23,v)),.006,28);
  const fore=(u,v)=>{
    const a=tau*u,r=w*(.053-.018*v+.015*Math.sin(v*Math.PI));
    return [Math.sin(a)*r,.032-.264*v,Math.cos(a)*r];
  };
  surface(elbow,o.robe?M.top:M.skin,21,10,fore);
  const palm=(u,v)=>{
    const a=tau*u,r=.017+.011*Math.sin(v*Math.PI);
    return [Math.sin(a)*r,-.219-v*.085,Math.cos(a)*(.034+Math.sin(v*Math.PI)*.017)];
  };
  surface(elbow,M.skin,18,8,palm);
  for(let i=0;i<4;i++){
    const z=.034-i*.022,l=[.069,.078,.073,.059][i];
    curve(elbow,M.skin,[[0,-.292,z],[0,-.318,z],[-side*.016,-.3-l*.82,z*.95],[-side*.027,-.3-l,z*.89]],.0108-i*.0005,8,7);
    ball(elbow,M.skin,-side*.027,-.3-l,z*.89,.009,.009,.01);
  }
  curve(elbow,M.skin,[[0,-.254,.028],[-side*.025,-.278,.056],[-side*.04,-.315,.05]],.015,8,8);
}
