// Små ruiner och utflykter utan nya berättelseflaggor.
import * as T from 'three';
import {form} from './anatomy.js';
const V=(...a)=>new T.Vector3(...a);
const sites=[
  ['home',-17,113],['village',-18,-13],['ranch',-31,31],['pass',21,38],
  ['field',-84,98],['field',115,-72],['willowmere',-30,-26],['stormreach',37,51],
  ['desert',-92,49],['galecrown',-28,28],['sea',-58,-195],['frost',-74,76],['othrys',-105,50]
];
const offset={ranch:1000,pass:2000,field:3000,willowmere:4000,stormreach:5000,desert:8000,galecrown:17000,sea:21000,frost:26000,othrys:32000};
export function wayside(S,exp){
  const W=S.world,M=W.builder.M,P=S.player,{register,reward,mark}=exp;
  exp.ruins=[];
  for(const [i,[id,dx,z]] of sites.entries()){
    const x=(offset[id]||0)+dx,key='ruin'+i,a=S.areas.get(id);
    const H=W[({willowmere:'willow',stormreach:'reach',galecrown:'gale'})[id]||id].H;
    const pos=V(x,H(x,z),z);
    const g=new T.Group();a.root.add(g);g.position.copy(pos);
    // De låga stenarna ligger utanför den öppna mitten av cirkeln.
    const stone=id==='desert'?M.sandstone:M.marble;
    for(let k=1;k<10;k++){
      const u=k*Math.PI/5,X=x+Math.sin(u)*2.65,Z=z+Math.cos(u)*2.65;
      const h=k===3||k===7?2.45:.35+.21*Math.cos(k+i);
      const m=new T.Mesh(form(.87,h+.42,.71,undefined,.089),stone);
      m.position.set(X-x,H(X,Z)-pos.y+h*.5-.19,Z-z);m.rotation.set(0,u,.1*Math.cos(i+k));
      g.add(m);
      if(h>1){
        const c=new T.Mesh(new T.CylinderGeometry(.31,.43,h,8));c.position.set(X,H(X,Z)+h/2,Z);a.collision.add(c);
      }
    }
    const shard=new T.Mesh(new T.OctahedronGeometry(.28),new T.MeshStandardMaterial({color:0xffced4,emissive:0xfd3247,emissiveIntensity:1.55}));
    g.add(shard);
    mark(a,key,pos,'Broken circle');
    a.updaters.push(t=>{
      g.visible=S.phase==='free'&&P.feet.distanceToSquared(pos)<120**2;
      shard.visible=!S.state.opened[key];shard.rotation.y=t;shard.position.y=1+.14*Math.sin(t*2);
    });
    const it=register(a,pos,'Take the heart fragment',()=>reward(key),()=>S.phase==='free'&&!S.state.opened[key]);
    exp.ruins.push({pos,it,key});
  }

  exp.pools=[];
  for(const [id,region,x,z] of [['ranch','ranch',1036,-26],['field','field',2940,68],['willowmere','willow',4024,38]]){
    const a=S.areas.get(id),pos=V(x,W[region].H(x,z),z),key='catch-'+id;
    const pole=new T.Mesh(new T.CylinderGeometry(.012,.036,2.4,8),M.wood);
    pole.rotation.x=-.57;pole.position.copy(pos).add(V(0,.84,-.38));a.root.add(pole);
    const bob=new T.Mesh(new T.SphereGeometry(.11,10,7),new T.MeshStandardMaterial({color:0xff5e39,emissive:0xff3d23}));
    a.root.add(bob);bob.visible=false;
    let wait=null;
    a.map.pois.push({x,z,icon:'stone',label:'Fishing'});
    const it=register(a,pos,()=>wait===null?'Cast a line':wait>0?'Wait for a bite…':'Reel in!',()=>{
      if(wait===null){wait=1.6+Math.random()*2;toast('Watch the float. Reel in when it dips.');return;}
      if(wait>0)toast('Too soon. The fish slipped away.');
      else{
        const first=S.state.seen[key]!==S.clock.day;
        S.inventory.addShards(first?8:2);S.state.seen[key]=S.clock.day;
        S.sfx.play('shard',{vol:.75});toast(first?'Fresh catch · 8 shards':'Small catch · 2 shards');S.save(true);
      }
      wait=null;
    });
    const toast=text=>S.hud.toast(text,2200);
    a.enterFns.push(()=>{wait=null;});
    a.updaters.push((t,dt)=>{
      if(P.feet.distanceTo(pos)>3||S.dialog.active||S.cinematic)wait=null;
      bob.visible=wait!==null;
      if(wait===null)return;
      const prev=wait;wait-=dt;
      bob.position.copy(pos).add(V(0,.66+.08*Math.sin(t*9)-(wait<0?.42:0),-1.42));
      if(prev>0&&wait<=0)S.sfx.play('choice');
      if(wait< -1.35){toast('It got away.');wait=null;}
    });
    exp.pools.push({it,pos});
  }

  // Ett ridprov längs landsvägen. Första bågen startar klockan, avsittning avbryter.
  const a=S.areas.get('field'),points=[[0,182],[-8,150],[-14,110],[-6,70],[10,40],[12,0],[4,-40]];
  const gates=points.map(([u,z])=>{
    const x=u+3000;
    const hoop=new T.Mesh(new T.TorusGeometry(3,.065,6,36),new T.MeshBasicMaterial({color:0xffd379,transparent:true,opacity:.77,depthWrite:false}));
    hoop.position.set(x,W.field.H(x,z)+1.2,z);a.root.add(hoop);hoop.visible=false;return hoop;
  });
  let next=0,left=0;
  a.map.pois.push({x:3000,z:182,label:'Grumble race',icon:'stone'});
  a.enterFns.push(()=>{next=0;});
  a.updaters.push((t,dt)=>{
    if(!P.mount||S.phase!=='free')next=0;
    gates.forEach((g,j)=>g.visible=!!P.mount&&(j===next||j===next+1));
    if(!P.mount||S.phase!=='free')return;
    if(next&&((left-=dt)<=0)){next=0;S.hud.toast('Time is up. Ride through the first gate to retry.',2600);return;}
    const v=gates[next].position;
    if(Math.hypot(P.feet.x-v.x,P.feet.z-v.z)>3.4)return;
    if(!next)left=41;
    S.sfx.play('choice');
    if(++next===gates.length){
      const seconds=41-left,record=seconds<(S.state.bestRace??Infinity);
      if(record){S.state.bestRace=seconds;S.inventory.addShards(25);S.save(true);}
      S.hud.toast(seconds.toFixed(1)+' s'+(record?' · New record · 25 shards':' · Finish'),3500);
      next=0;
    }else S.hud.toast('Ride north · '+next+'/'+gates.length+' · '+Math.ceil(left)+' s left',2200);
  });
}
