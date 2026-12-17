// Lådan följer en kort bana i gräset. Flytta dess kollisionslåda tillsammans med modellen.
import * as THREE from 'three';
import { box } from './geom.js';

export function practiceCrate(world,collider,hud){
  const area=world.areas.get('home'),M=world.builder.M;
  const g=new THREE.Group(),x=1,H=world.home.H;
  area.root.add(g);
  function plank(w,h,d,m,y,z){
    const board=new THREE.Mesh(box(w,h,d,1),m);
    board.position.set(0,y,z);
    board.castShadow=board.receiveShadow=true;
    g.add(board);
    return board;
  }
  for(let i=0;i<5;i++)plank(1,.185,1,M.wood,.095+i*.194,0);
  for(const side of [-1,1]){
    for(const y of [.09,.88])plank(1.05,.12,.065,M.woodDark,y,.51*side);
    plank(1.14,.095,.058,M.woodDark,.48,.51*side).rotation.z=side*.59;
  }
  const b=collider.addBox(0,0,0,1,1,1,'practice');
  b.area=area.id;
  function place(z){
    const y=H(x,z);
    g.position.set(x,y,z);
    b.min.set(x-.52,y-.08,z-.54);
    b.max.set(x+.52,y+.97,z+.54);
  }
  place(97);
  let hinted=false;
  return (p,dt)=>{
    p.pushing=0;
    if(world.areas.id!=='home'||!p.grounded||p.state!=='move'||p.carried||p.mount||p.autoWalk)return;
    const dz=g.position.z-p.feet.z;
    if(Math.abs(p.feet.x-x)>.64||Math.abs(dz)>1.24||Math.abs(p.feet.y-g.position.y)>.48)return;
    if(!hinted){hud.toast('Hold Shield and move toward or away from the crate.',3400);hinted=true;}
    if(!p.shielding||Math.abs(p.wish.z)<.65||Math.abs(p.wish.x)>.42)return;
    const target=THREE.MathUtils.clamp(g.position.z+p.wish.z*1.6*dt,94,99);
    const delta=target-g.position.z;
    // Dra bara med lådan så länge Cello står kvar vid den.
    if(!delta||delta*dz>0&&Math.abs(dz)>1)return;
    p.pushing=Math.sign(dz);
    p.facing=dz<0?Math.PI:0;
    place(target);
  };
}
