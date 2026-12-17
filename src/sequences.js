// Bildmanus. Alla punkter är världskoordinater. Den ursprungliga texten och valens funktioner ligger kvar.
import { iceCrown } from './visions.js';
import * as THREE from 'three';
import { CRAWL } from './opening.js';
const V=(...a)=>new THREE.Vector3(...a);
const move=(length,from,to,lens,extra={})=>({length,from,to,lens,...extra});
const lineTime=text=>Math.max(3.2,1.1+text.length*.053);
const follow=(p,...offsets)=>offsets.map(d=>p.clone().add(V(...d)));
const hold=p=>[p,p];
const glow=(s,point,color=0xff9940)=>{s.lights.flash(point,color,32,12,1.6);s.fx.burst('spark',point,24,color);};

export const landscapes=[
  ['home',[-1,2.1,94],[-6,1.8,105]],
  ['field',[3000,9,65],[2950,5,-12]],
  ['desert',[8070,9,27],[8180,12,0]],
  ['sea',[21029,13,-157],[21000,3,-189]],
  ['frost',[26013,5,139],[26006,3,115]],
  ['othrys',[31867,9,17],[31950,14,4]],
  ['village',[7,7,-66],[0,2,-79]],
];
function island(index,text,length=lineTime(text)){
  const [area,p,q]=landscapes[index],a=V(...p),b=V(...q);
  return move(length,[a,a.clone().lerp(b,.08).add(V(1,.34,0)),a.clone().lerp(b,.19)],hold(b),[58,49],{area,text});
}

export function opening(f){
  const s=f.s,P=s.player,H=s.world.interiors.house,b=H.bed,w=H.window,t=s.titan;
  const [realm,gifts,storm,home,last]=CRAWL;
  const awake=b.clone().add(V(1.35,-.5,.7));
  const getUp=()=>{
    if(P.state!=='sleep')return;
    s.introAlarm=true; P.setState('move'); P.teleport(awake); P.facing=Math.PI*.85;
  };
  const beam=V(0,3.8,0);
  const giftsShot=(i,kind,offset)=>move(lineTime(gifts[i]),[[3,4,5],[1,4.6,4.4],[-1.3,4.1,4]],hold(beam),[48,38],{
    area:'village',text:gifts[i],
    enter:()=>s.sfx.play('crystal',{vol:.33}),
    act:(k,t)=>{
      const list=kind.split(' ');
      list.forEach((v,j)=>f.prop(v,beam.clone().add(V((j-(list.length-1)/2)*1.25,0,0)),offset,t+j));
    }
  });
  const shots=[
    move(lineTime(realm[0]),[[6,2.1,8],[4,3.4,8],[2,5,7]],[[0,4,0],[0,7,0]],[53,48],{
      area:'village',text:realm[0],music:'hymn',
      act:(k,t)=>{for(let i=-1;i<=1;i++){
        const a=beam.clone().add(V(i*1.7,t*1.1,.2));
        if(Math.floor(t*14)!==Math.floor((t-.03)*14))s.fx.burst('spark',a,2,0xffdb94);
      }}
    }),
    move(lineTime(realm[1]),[[42,10,46],[37,18,38],[24,22,32]],[[0,4,0],[-8,4,0]],[68,59],{area:'village',text:realm[1]}),
    island(1,realm[2]),
    giftsShot(0,'hammer',2.4),giftsShot(1,'hammer sandals trident',1.45),giftsShot(2,'prism',2.35),
    {...island(5,storm[0]),music:'whispers',enter:()=>s.sfx.play('thunder',{vol:.4})},
    move(lineTime(storm[1]),follow(t.home,[8,1,1],[6,1.2,3]),follow(t.home,[0,3.7,0],[0,5,0]),[62,54],{
      area:'village',text:storm[1],cues:[[.6,()=>t.roar()]]
    }),
    move(lineTime(storm[2]),[[9,8,27],[7,6,23]],[[0,3,6],[-8,3,7]],[58,52],{area:'village',text:storm[2]}),
    island(0,home[0]),
    move(lineTime(home[1]),[[9,2,123],[7,1.5,122]],[[4,1,118],[1,1,117]],[54,46],{area:'home',text:home[1]}),
    move(3.6,follow(b,[3.2,1.8,2.5],[1.8,1.3,1.2]),follow(b,[0,.3,0],[0,.3,-.4]),[50,43],{music:'quiet',text:last[0]}),
    move(2.6,follow(b,[1.55,1.15,.51],[1.26,.94,.18]),follow(b,[0,.3,-.38],[0,.32,-.49]),[44,39],{enter:()=>s.sfx.play('huff',{vol:.34})}),
    move(1.9,follow(b,[3.5,1.75,3.6],[3.7,1.27,3.4]),follow(b,[.2,.25,0],[1.3,.85,.66]),[62,50],{
      enter:()=>{
        s.holdMusic(null);s.introAlarm=true;s.sfx.play('thunder');s.sfx.play('slam',{at:w,vol:.86});s.rig.shake(.92);
        s.lights.flash(w.clone().add(V(0,0,.7)),0xff7722,75,10,1.5);
        for(let i=0;i<4;i++)s.fx.burst('ash',b.clone().add(V(i,2.6,1)),19);
      },
      cues:[[.28,()=>{getUp();P.vel.y=2.4;s.sfx.play('hup',{vol:.7});}],[.6,()=>s.sfx.play('roar',{vol:.42})]]
    }),
    move(3.8,follow(w,[1.5,.3,3.7],[.78,-.08,3.3]),follow(w,[.2,-.55,1.5],[0,-.04,.1]),[48,39],{
      who:'Maren',text:'HELP! Somebody... please, help us!',focus:[1.6,3.28],
      enter:()=>{getUp();P.autoWalk={yaw:Math.atan2(w.x-P.feet.x,w.z-P.feet.z),speed:.31};},
      cues:[[.55,()=>{P.autoWalk=null;P.vel.set(0,0,0);}],[1.25,()=>{s.sfx.play('roar',{vol:.32});s.rig.shake(.27);}]],
      leave:()=>{P.autoWalk=null;}
    }),
    move(3.7,follow(b,[2.8,1.65,2.65],[1.8,1.74,3.6]),follow(b,[1.13,.91,.35],[1.1,1,0]),[47,60],{text:'An orange glow flickers in the window. The scream came from Hollowbrook.'})
  ];
  f.play('opening',shots,()=>{
    getUp();P.vel.set(0,0,0);P.facing=Math.PI;
    s.opening=false;s.cinematic=false;s.holdMusic(null);
    s.rig.yaw=P.facing+Math.PI;
    s.hud.toast('Something is terribly wrong in Hollowbrook! Hurry outside, and follow the path north.',5200);
  },{cleanup:()=>{
    P.autoWalk=null;
    s.titan.model.root.visible=true;
    for(const fire of s.world.villageFires)fire.group.visible=true;
  }});
}

export function village(f){
  const s=f.s,t=s.titan,m=s.npcs.maren.pos,h=t.home;
  s.combat.unlock(true);s.player.vel.set(0,0,0);
  f.play('hollowbrook',[
    move(3.7,[[7,9.5,37],[5,7,32],[-1,6,27]],[[-6,1.5,9],[-10,2.6,9]],[62,50],{
      music:'warlord',text:'The village is burning.',enter:()=>{t.roarT=15;}
    }),
    move(4.4,follow(h,[8,.73,3],[6,1,1],[5,1.6,2]),follow(h,[-2,2,0],[0,4.5,0]),[65,53],{
      act:(k,sec)=>{
        t.pos.x=h.x-3*(1-k);
        t.facing=1.41;
        t.animate(1/60,k<.92?1:0);
      },cues:[[.68,()=>t.onImpact('step',t.pos)],[2.12,()=>t.onImpact('step',t.pos)],[2.91,()=>t.roar()]]
    }),
    move(3.6,follow(m,[2.8,.52,3.2],[1.9,.92,1.95],[1.3,1.08,1.48]),follow(m,[0,.71,0],[0,.89,0]),[52,42],{
      who:'Maren',text:'Help...! Is anyone there?',enter:()=>s.lights.flash(m.clone().add(V(-1.3,1.35,1)),0xff913c,7,6,3.6)
    }),
    move(2.1,[[1.32,2.3,35],[.5,2.2,36]],[[2,1.3,18],[0,1.35,29]],[48,61])
  ],()=>{
    s.phase='prologue';s.cinematic=false;s.holdMusic(null);
    s.hud.toast('Someone is calling for help among the burned houses.',4200);
  },{cleanup:()=>t.pos.copy(h)});
}

const relics={hammer:[0x86cfff,'thunder'],prism:[0xffcd48,'crystal'],scales:[0x66ffdf,'page'],sandals:[0xc4faff,'gust'],trident:[0x3cdafa,'stroke'],mask:[0x76ff63,'crystal']};
export function relicShots(f,kind,done){
  const data=relics[kind];
  if(!data)return false;
  const s=f.s,a=s.player.facing,p=s.player.feet.clone(),at=p.clone().add(V(0,2.15,0));
  const point=(d,y,turn)=>p.clone().add(V(d*Math.sin(a+turn),y,d*Math.cos(a+turn)));
  f.play(kind,[
    move(1.45,[point(3.3,1.1,-.72),point(2.7,1.48,-.16)],follow(p,[0,1.38,0],[0,1.92,0]),[53,44]),
    move(2.3,[point(2,2.12,-.1),point(1.8,2.3,.26),point(2.2,2.42,.51)],hold(at),[42,34],{
      enter:()=>{s.sfx.play(data[1],{at,vol:.51});glow(s,at,data[0]);},
      cues:[[.72,()=>s.fx.shockwave(at,data[0],2.2)]]
    })
  ],done);
  return true;
}

// Höjd, avstånd, kamerans sida, färg och ljud för varje väsen.
const giants={
  Hrungnir:[5.6,9,-.47,0x8ddaff,'stomp'],Apophis:[2.2,8,.55,0xffb550,'roar'],
  Ammit:[3.6,8,-.81,0x7dffdd,'slam'],Typhon:[16,22,.55,0xb7e6ff,'gust'],
  Ketos:[3,11,-.54,0x62dafe,'stroke'],Thrym:[8,14,.62,0xace2ff,'stomp'],Kronos:[11,18,-.34,0xca81ff,'thunder']
};
export function bossShots(f,actor,name,subtitle,dying){
  if(!actor?.pos||f.active)return;
  const s=f.s,p=s.player.feet,[height,d,side,color,sound]=giants[name];
  f.boss={name,actor,height,area:s.areas.id};
  const aim=()=>{
    if(name==='Ketos')return actor.pos.clone();
    const point=actor.chest?.clone()||actor.pos.clone().add(V(0,height*.55,0));
    if(name==='Thrym')point.y-=2.55;
    if(name==='Typhon')point.y+=1.38;
    if(name==='Ammit')point.y-=.24;
    return point;
  };
  const turn=Math.atan2(p.x-actor.pos.x,p.z-actor.pos.z);
  const shot=(length,angle,range,lift,lens,more)=>move(length,hold(p),hold(p),lens,{
    act:(k,t,pos,look)=>{
      look.copy(aim());
      const a=turn+angle*(1-k*.7);
      pos.copy(look).add(V(Math.sin(a)*range*(1-k*.21),lift+k*.5,Math.cos(a)*range*(1-k*.21)));
      if(name==='Ketos'){
        // Dyk med huvudet och följ det från bassängens insida.
        const inward=actor.center.clone().sub(look).setY(0).normalize();
        pos.copy(look).addScaledVector(inward,range*.8).addScaledVector(V(inward.z,0,-inward.x),range*.42);
        pos.y=Math.min(actor.surface()-.42,look.y+1.15);
      }else if(name==='Typhon')pos.y=look.y+1.8-3*k;
      else pos.y=Math.max(p.y+.53,pos.y);
    },...more
  });
  const light=()=>{
    const point=aim().lerp(p.clone().add(V(0,1.4,0)),.24);
    point.y+=1.6;
    s.lights.flash(point,color,19,19,3.6);
  };
  f.play(name+(dying?'-fall':'-rise'),dying?[
    shot(.8,-side,d*.66,.54,[43,36],{enter:()=>glow(s,aim(),color)}),
    shot(1.15,side,d*1.2,1.1,[47,57],{enter:()=>{s.fx.burst('ash',aim(),28);s.rig.shake(.29);}})
  ]:[
    shot(1.48,side,d,-height*.33,[64,53],{enter:()=>{light();s.sfx.play(sound,{at:aim(),vol:.65});}}),
    shot(2.28,-side*.54,d*.87,-height*.13,[48,41],{title:name,text:subtitle,enter:()=>{light();s.fx.burst('spark',aim(),24,color);}})
  ],null,{boss:true,dying});
}

export function finale(f,pages,credits){
  const s=f.s,e=s.state.ending,royal=e==='crowned';
  const order=royal?[5,5,2,3,4,0]:e==='dawn'?[3,6,1,4,5,0]:[4,6,5,3,1,0];
  const shots=pages.flatMap((page,i)=>page.map((line,j)=>{
    const view=island(i===pages.length-1?0:order[Math.min(i,5)],line);
    if(j)view.from.reverse();
    if(i===0&&j===0){view.title=e[0].toUpperCase()+e.slice(1);view.music=royal?'warlord':e==='dawn'?'dawn':'quiet';}
    if(royal&&i===1){
      const p=s.player.feet.clone().add(V(0,1.38,0)),a=s.player.facing;
      view.area=undefined;view.from=follow(p,[Math.sin(a-.4)*3,.1,Math.cos(a-.4)*3],[Math.sin(a)*2,-.15,Math.cos(a)*2]);
      view.to=hold(p);
      view.enter=()=>glow(s,p,0xac5eff);
      view.act=(k,t)=>iceCrown(f,s.player.feet,a,2+t,'take');
    }
    return view;
  }));
  f.play(e,shots,()=>{s.holdMusic('hymn',9999);credits();});
}
