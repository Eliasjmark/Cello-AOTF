// Återanvänd samma figur som i tronsalen. En syn får aldrig flytta den riktiga bossen.
import * as THREE from 'three';
import { buildKronos } from './othryskit.js';
const V=(...a)=>new THREE.Vector3(...a);
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>x*x*(3-2*x);
function model(f){
  if(!f.apparition){
    const m=f.apparition=buildKronos();
    m.root.traverse(o=>{if(o.isPointLight)o.visible=false;});
    m.M.eye.color.multiplyScalar(5);
    m.M.ice.roughness=.21;
    m.M.ice.metalness=.38;
    m.M.ice.emissive.set(0x485084);
    f.circlet=m.crown.clone();
    const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.125),m.M.eye);
    for(let i=0;i<18;i++){
      const g=gem.clone(),a=i*Math.PI/9;
      g.position.set(Math.sin(a)*1.06,.08,Math.cos(a)*1.06);
      f.circlet.add(g);
    }
    f.shards=f.circlet.children.map(g=>g.position.clone());
  }
  return f.apparition;
}

export function iceCrown(f,p,a,t,state){
  model(f);
  const c=f.circlet;
  if(!c.parent)f.props.add(c);
  const forward=V(Math.sin(a),0,Math.cos(a)),side=V(forward.z,0,-forward.x);
  const take=state==='take', broken=state==='shatter';
  const u=smooth(clamp(t/1.45));
  const size=take?.174:.405;
  c.scale.setScalar(size);
  const lift=take?u:0;
  c.position.copy(p).addScaledVector(forward,1.08).y+=.19;
  if(lift){
    const head=f.s.player.model.head;
    const brow=head.localToWorld(V(.03,.228,.018));
    c.position.lerp(brow,lift);
  }
  c.rotation.set(0,a+.12*t,0);
  for(let i=0;i<c.children.length;i++){
    const obj=c.children[i],orig=f.shards[i];
    obj.position.copy(orig);
    const v=broken?clamp((t-.27)/2.4):0;
    obj.scale.setScalar(1-v);
    obj.position.x+=orig.x*v*3;
    obj.position.z+=orig.z*v*3;
    obj.position.y+=v*(3+i%7);
  }
  const look=c.position.clone().add(V(0,.18+u*(broken?.88:take?-.35:0),0));
  const cam=look.clone().addScaledVector(forward,1.9).addScaledVector(side,.68-u*.52);
  cam.y+=.79-.38*u-.45*lift;
  f.frame(cam,look,50-6*u);
}

export function vision(f,shot,t){
  const sea=shot.startsWith('sea'),leave=shot.endsWith('exit'),forming=shot.endsWith('rise');
  const m=model(f);
  if(!m.root.parent)f.props.add(m.root);
  const k=smooth(clamp(t/3.3)),u=leave?k:0;
  const scale=sea?1.5:2.6;
  const b=sea?V(21000,0,-172):V(26010,14,100);
  if(leave)b.add(sea?V(0,42*u,-77*u):V(79*u,5*u,-18*u));
  const y=forming?1-k:0;
  m.root.position.copy(b);
  m.root.position.y+=scale*(Math.sin(t*3)*.17-15*y);
  m.root.rotation.y=.27+u*(sea?3:1.55);
  m.root.scale.setScalar(scale);
  m.scythe.visible=!sea&&!forming;
  m.crown.visible=!sea;
  m.head.rotation.x=.45*y+.16;
  m.arms.forEach(({sh},i)=>sh.rotation.x=.17+Math.sin(t*3+i*Math.PI)*(.09+u*.44));
  for(const mat of m.mats){
    mat.transparent=true;
    mat.opacity=sea?.43:1-.86*y;
  }
  const look=b.clone().add(V(0,scale*(9.6-6*y),0));
  const eye=sea?V(21017,3.8,-143):V(26013,7,143);
  eye.x+=u*14;
  f.frame(eye,look,59+12*u-9*k);
}

// Hoppa till axeln, slå ned och hoppa undan. Kroppens riktiga kollisionspunkt ändras aldrig.
export function rescue(f,n,titan,sec,c){
  const m=n.model;
  const root=titan.model.root;
  root.updateMatrixWorld(true);
  const target=titan.model.armR.getWorldPosition(V()).add(V(0,.37,0));
  const right=V(Math.cos(titan.facing),0,-Math.sin(titan.facing)),front=V(-right.z,0,right.x);
  const from=target.clone().addScaledVector(right,3.8).addScaledVector(front,1.4);
  from.y=titan.pos.y;
  const up=clamp(sec/1.26),down=clamp((sec-1.83)/1.14);
  const pos=from.clone().lerp(target,up-down);
  pos.y+=Math.sin(Math.PI*up)*2.6+Math.sin(Math.PI*down)*1.32;
  if(sec>2.97)pos.lerp(n.pos,smooth(clamp((sec-2.97)/1.4)));
  m.root.position.copy(pos);
  m.root.rotation.y=titan.facing-1.72;
  m.armR.rotation.x=-2.95+smooth(clamp((sec-1.18)*5))*2.45;
  m.legR.rotation.x=-.81*(up-down);
  m.kneeL.rotation.x=1.28*(up-down);
  m.torso.rotation.x=.8*Math.exp(-((sec-1.49)**2)*12);
  if(!c.hit&&sec>1.36){
    c.hit=true;
    f.s.sfx.play('clang',{at:target});
    f.s.sfx.play('thunder',{vol:.55});
    f.s.rig.shake(.55);
    f.s.lights.flash(target,0x76daff,104,13,1.17);
    f.s.fx.burst('spark',target,51,0x8be4ff);
    f.s.fx.shockwave(target,0x86cfff,6);
  }
  const look=target.clone().lerp(pos,.58*(1-down)).add(V(0,.35,0));
  f.frame(look.clone().addScaledVector(front,6+down*5).addScaledVector(right,1.1+down).add(V(0,.3,0)),look,55-up*12+down*17);
}
