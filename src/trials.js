// Frivilliga sidokammare. Varje rum har egen säker återstart och en väg tillbaka.
import * as T from 'three';
import {guardian} from './guardian.js';
const V=(...a)=>new T.Vector3(...a);
const relics={
  hammer:['Hammer','Break the iron seal'],prism:['Prism','Split the light'],scales:['Scales','Weigh the dead'],
  sandals:['Sandals','Outrun the wind'],trident:['Trident','Draw back the tide'],mask:['Mask','Send your shadow']
};
const halls=[
  ['bfurnace','entrance','The Copper Bell','hammer',0xef8736],
  ['pbarque','entrance','Solar Kiln','prism hammer',0xffc247],
  ['nhall','entrance','Dust Gallery','scales prism hammer',0x66ccad],
  ['shall','bottom','The High Pendulum','sandals hammer prism',0x8ccded],
  ['tdeep','fromGate','Saltworks','trident hammer scales',0x268bde],
  ['flab','entrance','Mirror Passage','mask prism sandals',0x9cd4ee],
  ['ohall','entrance','The Six Locks','mask prism trident hammer scales sandals',0xc182ff]
];
const hunts=[
  ['field','Titan Whelp',2960,-26,'brute'],
  ['desert','Dune Worm',8074,36,'ram'],
  ['sea','Reef Hunter',21044,-186,'reaver'],
  ['frost','Polar Bear',26049,88,'frost']
];
function crystal(parent,p,color,size=.36){
  const m=new T.Mesh(new T.OctahedronGeometry(size),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.75,roughness:.27,metalness:.3}));
  m.position.copy(p);m.scale.y=1.6;parent.add(m);return m;
}
function block(parent,x,y,z,w,h,d,m){
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o;
}
function room(B,a,x,z,accent){
  const {M}=B;
  const slab=(i,j,k,w,h,d,m)=>B.solid(block(a.S,x+i,j,z+k,w,h,d,m));
  slab(0,-.35,0,21,.7,21,M.mosaic);
  slab(0,7,0,21,.5,21,M.brick);
  for(const s of [-1,1]){
    slab(10*s,3,0,.7,8,21,M.brick);
    slab(0,3,10*s,21,8,.7,M.brick);
    for(const i of [-8,-4,0,4,8]){
      slab(9.54*s,3,i,.65,6,.83,M.rock);
      for(const h of [.3,5.75])slab(9.48*s,h,i,.96,.58,1.04,M.marble);
      for(const j of [1.35,4.7])block(a.S,x+9.56*s,j,z+i,.88,.11,.95,M.gold);
    }
    for(const t of [-1,1]){
      slab(2.42*s,2.4,8.94*t,1,4.8,1,M.marble);
      crystal(a.root,V(x+2.42*s,3.54,z+8.38*t),accent,.22);
      slab(0,4.57,8.94*t,5.8,.56,1.13,M.rock);
    }
    for(const j of [-7,7])crystal(a.root,V(x+8.85*s,2.6,z+j),accent,.47);
  }
  const lamp=new T.PointLight(accent,26,13,1.75);lamp.position.set(x,4,z);a.root.add(lamp);
  a.map.islands.push({outline:[[-10,-10],[10,-10],[10,10],[-10,10]].map(([u,v])=>[x+u,z+v]),cx:x,cz:z,r:10,label:'',col:'#3b3531'});
}
export function expeditions(S){
  const {world:W,areas:A,player:P,enemies:E}=S,B=W.builder;
  const free=()=>S.phase==='free';
  const register=(a,p,label,run,ok=free,radius=2.15)=>{
    const it={area:a.id,pos:()=>p,label,run,ok,radius};
    S.interactions.push(it);return it;
  };
  const toast=t=>S.hud.toast(t,3200);
  function reward(id){
    const s=S.state;
    if(s.opened[id])return;
    s.opened[id]=true;
    s.pieces=((s.pieces||0)+1)%4;
    S.inventory.addShards(20);
    if(!s.pieces){
      s.hearts++;P.maxHp=S.maxHpFor(s);P.hp=P.maxHp;S.hud.setHearts(P.hp,P.maxHp);
    }
    S.sfx.play('fanfare');S.fx.burst('spark',P.feet,28,0xffcb71);
    toast((s.pieces?'Heart fragment · '+s.pieces+' of 4':'A new heart!')+'  ·  20 shards');S.save(true);
  }
  function mark(a,id,p,label){
    (a.secrets??=[]).push(id);
    a.map.pois.push({x:p.x,z:p.z,label,icon:'heart',secret:id});
    a.updaters.push(()=>{
      if(free()&&P.feet.distanceToSquared(p)<196)S.state.seen[id]=true;
    });
  }
  const trials=[];
  for(const [i,[base,key,name,order,tint]] of halls.entries()){
    const origin=A.get(base),gate=origin.entries[key];
    const portal=gate.pos.clone().add(V(Math.cos(gate.facing)*1.62,1.09,-Math.sin(gate.facing)*1.62));
    const rune=crystal(origin.root,portal,tint,.28);
    origin.sideGate={portal,name};
    origin.updaters.push(t=>{rune.rotation.y=t;rune.position.y=portal.y+.09*Math.sin(t*2);});
    const id='trial'+(i+1),x=36000+400*i;
    const a=A.create({id,name,sub:'Optional trial',indoor:true,trial:true,fog:{near:6,far:31,color:0x25212b}});
    B.begin(a);B.bounds(x-14,x+14,-74,14);
    const sequence=order.split(' '),at=(k,u,v)=>V(x+u,0,-30*k+v);
    const back=()=>S.travel(base,key,{walk:false,door:true});
    const jump=k=>S.travel(id,'room'+k,{walk:false,door:true});
    const record=()=>S.state.trials[id]??={step:0,wave:0};
    const listed=register(origin,portal,()=>name+' · Trial',()=>jump(0));
    const sigils=[],party=[],switches=[];
    for(let k=0;k<3;k++){
      const z=-30*k;
      room(B,a,x,z,tint);
      a.entries['room'+k]={pos:at(k,0,6.6),facing:Math.PI};
      a.map.pois.push({x,z,label:['Relic seals','The watch','Vault'][k],icon:'stone'});
      register(a,at(k,0,8.85),k?'Previous chamber':'Return to the passage',k?()=>jump(k-1):back,free,1.94);
      if(k<2)register(a,at(k,0,-8.51),'Next chamber',()=>{
        if(k===0&&record().step<sequence.length)return toast('Read the seals. Touch the relics in order.');
        if(k===1&&record().wave<2)return toast('Defeat both waves to claim the vault key.');
        jump(k+1);
      });
    }
    const clue=()=>sequence.slice(record().step).map(k=>relics[k][1]).join('  ·  ');
    const choices=[...sequence];
    for(const r of Object.keys(relics))if(!choices.includes(r)&&choices.length<4)choices.push(r);
    choices.sort((a,b)=>Object.keys(relics).indexOf(a)-Object.keys(relics).indexOf(b));
    for(let j=0;j<choices.length;j++){
      const relic=choices[(j+i+1)%choices.length],p=at(0,j%2===0?-5:5,4-4*Math.floor(j/2));
      B.solid(block(a.S,p.x,.5,p.z,1,1,1,B.M.marble));
      const gem=crystal(a.root,p.clone().add(V(0,1.6,0)),tint);
      sigils.push({gem,relic});
      switches.push(register(a,p,()=>relics[relic][0]+' seal',()=>{
        const s=record();
        if(s.step===sequence.length)return toast('All seals are open.');
        if(sequence[s.step]!==relic){s.step=0;S.sfx.play('menuDeny');toast('The seals reset. '+clue());S.save(true);return;}
        if(!S.state.items[relic])return toast('Find the '+relics[relic][0]+' and come back.');
        s.step++;S.fx.burst('spark',gem.position,18,tint);S.sfx.play('shard',{vol:.6});
        toast(clue()||'The watch chamber is open.');S.save(true);
      }));
    }
    const inscription=block(a.S,x,.041,1,1.86,.075,1.86,B.M.runes);
    inscription.rotation.y=.78;
    register(a,at(0,0,1),'Read the pattern',()=>S.read([clue()||'The passage north is open.']));
    const waves=[['askling','shield'],['shield',i>1?'mummy':'askling',...(i>3?['askling']:[])]];
    for(const [k,list] of waves.entries())for(const [j,kind] of list.entries()){
      const p=at(1,[3,-3,0][j],-3-j);
      const e=E.add(p,[p.clone(),at(1,0,2)],{area:id,group:id,kind,dormant:true,respawn:false,bounds:{x0:x-8,x1:x+8,z0:-38,z1:-22}});
      e.maxHp=e.hp=3+Math.floor(i*.65)+k;e.dmg=i>=4?2:1;e.reserveNoDisarm=true;e.wave=k;
      party.push(e);
    }
    function begin(){
      for(const e of party){
        e.dormant=true;e.permaDead=false;e.reset();e.facing=0;e.model.root.rotation.y=0;e.fleeTried=true;
        if(S.state.entry==='room1'&&e.wave===record().wave)e.wake();
      }
    }
    a.onTrial=begin;
    const lamp=new T.MeshBasicMaterial({color:tint,transparent:true,opacity:.32,depthWrite:false});
    for(const z of [-8.44,-38.44,-68.44,8.44,-21.56,-51.56]){
      const door=new T.Mesh(new T.TorusGeometry(1.76,.086,8,36),lamp);
      door.position.set(x,2.1,z);a.root.add(door);
    }
    const trap=block(a.root,x,.035,-30,18,.05,1.24,new T.MeshBasicMaterial({color:tint,transparent:true,opacity:.2}));
    const treasure=crystal(a.root,at(2,0,-4).add(V(0,1.5,0)),0xff666b,.57);
    B.solid(block(a.S,x,.49,-64,2,.98,1.8,B.M.marble));
    mark(a,id,at(2,0,-4),'Heart fragment');
    // I valvet måste spelaren faktiskt använda förmågorna. Första och sista plattan ligger nio meter isär.
    const plates=[-4.5,4.5].map(u=>{
      const disk=new T.Mesh(new T.CylinderGeometry(1.34,1.42,.09,32),new T.MeshStandardMaterial({color:0xd9c38b,emissive:tint}));
      disk.position.copy(at(2,u,0));a.root.add(disk);return disk;
    });
    const clues=[
      'Use Heavy Weight on both plates.',
      'Raise the prism on the left. Cross to the right and use Heavy Weight.',
      'Stand on the left among the dead. Return to the living and raise the prism on the right.',
      'Wear the sandals. Run from left to right in under three seconds.',
      'Dash across the left plate with the trident. Use Heavy Weight on the right.',
      'Cast a shadow onto the left plate. Hold the prism on the right.',
      'Send your shadow to the left plate. Dash across the right, then stand there with Heavy Weight.'
    ];
    let primed=false,seconds=0;
    a.enterFns.push(()=>{primed=false;seconds=0;});
    const near=(v,k)=>v.distanceToSquared(plates[k].position)<2.33;
    a.updaters.push((t,dt)=>{
      if(!free()||S.state.entry!=='room2'||S.fade||S.dialog.active||S.cinematic)return;
      const s=record(),left=near(P.feet,0),right=near(P.feet,1),shade=S.shadow.active&&S.shadow.area===id&&near(S.shadow.feet,0);
      if(!s.vault){
        if(i===3&&primed&&(seconds-=dt)<=0){primed=false;toast('Time ran out. Start on the left.');}
        if(!primed&&[(left&&P.heavy),(left&&P.prismUp),(left&&S.realm.dead),(left&&P.swift),(left&&P.state==='dash'),shade,(shade&&right&&P.state==='dash')][i]){
          primed=true;seconds=3;S.sfx.play('choice');
        }
        if(i===5&&!shade)primed=false;
        if(primed&&right&&[P.heavy,P.heavy,!S.realm.dead&&P.prismUp,P.swift,P.heavy,P.prismUp,P.heavy][i]){
          s.vault=true;S.sfx.play('shard',{vol:.8});toast('The vault key is glowing.');S.save(true);
        }
      }
      plates.forEach((disk,j)=>disk.material.emissive.setHex(s.vault||(!j&&primed)?0x22b884:tint));
    });
    register(a,at(2,0,3),'Read the vault stones',()=>S.read([clues[i]]));
    register(a,at(2,0,-4),()=>record().vault?'Use the vault key':'Inspect the lock',()=>{
      if(record().vault)reward(id);else S.read([clues[i]]);
    },()=>free()&&record().wave===2&&!S.state.opened[id]);
    register(a,at(2,0,-8),'Return to the passage',back);
    a.updaters.push(t=>{
      if(!free())return;
      const s=record();
      lamp.opacity=.33+.2*Math.sin(t*2);
      sigils.forEach(({gem,relic})=>{gem.rotation.y=t;gem.material.emissive.setHex(sequence.slice(0,s.step).includes(relic)?0x21ff9f:tint);});
      treasure.visible=!S.state.opened[id];treasure.rotation.y=t;
      trap.visible=s.wave<2;
      if(S.state.entry!=='room1'||s.wave>=2||S.fade||S.dialog.active||S.cinematic||P.state==='dead')return;
      const pulse=(t+i*.35)%3.5;
      trap.material.opacity=pulse<2?.08:pulse<3?.45:.96;
      if(pulse>=3&&Math.abs(P.feet.z+30)<.72&&P.feet.y<.56&&!P.dodgeInvulnerable)P.takeHit(1,at(1,0,0),{unblockable:true});
      if(party.some(e=>e.wave===s.wave&&e.alive))return;
      s.wave++;S.save(true);toast(s.wave===1?'Second wave!':'Vault key recovered.');begin();
    });
    trials.push({a,listed,sequence,switches,party,base,key,plates});B.end();
  }
  const hunters=hunts.map(([id,name,x,z,trait],i)=>{
    const a=A.get(id),at=V(x,W[id].H(x,z),z),key='hunt'+i;
    const e=E.add(at,[at.clone()],{area:id,respawn:false,bounds:{x0:x-10,x1:x+10,z0:z-10,z1:z+10}});
    Object.assign(e,{trait,bossName:name,dmg:2,maxHp:12+3*i,hp:12+3*i,reserveNoDisarm:true,speedMul:[.82,1.15,.96,1.05][i],isSmall:false});
    guardian(e,i,a);
    e.defeated=()=>reward(key);
    a.onHunt=()=>{
      e.home.y=S.groundAt(x,at.y,z)??at.y;
      a.loadReef?.();
      if(S.state.opened[key]){e.sleep();return;}
      e.permaDead=false;e.reset();e.facing=0;e.model.root.rotation.y=0;e.fleeTried=true;
    };
    mark(a,key,at,name);
    return e;
  });
  return {trials,hunters,reward,mark,register};
}
