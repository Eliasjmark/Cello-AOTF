// Tider i sekunder, hastigheter i meter per sekund, uthållighet i poäng.
import * as THREE from 'three';
export const feel = {
  sprint:9.5, hold:.16, capacity:100, sprintTime:5.6, regenTime:1.5, pause:.43,
  accel:26, brake:32, pivot:38, edgeTime:.26, leap:11, hardLand:13, hurtLand:25,
  parry:.2, evade:.15, counter:.9,
  difficulties:{
    Easy:{window:1.35,delay:1.27,damage:.68},
    Normal:{window:1,delay:1,damage:1},
    Hard:{window:.75,delay:.72,damage:1.5}
  },
  stop:{light:.044,heavy:.068,finish:.08},
  dodge:19, block:12, swim:14, wall:21
};

export function resetEnergy(p){
  p.shieldWasDown=false;
  p.parry=p.counter=p.slow=0;
  p.follow=p.charge=p.attackBuf=p.dodgeBuf=0;
  p.skid=p.edgeTap=p.leapTime=0;
  p.energy=feel.capacity;
  p.rest=p.fadeRing=p.runHold=0;
  p.exhausted=p.sprinting=p.runPressed=false;
}

export function spend(p,cost,continuous=false){
  if(p.exhausted || (!continuous && p.energy<cost))return false;
  p.energy=Math.max(0,p.energy-cost);
  p.rest=feel.pause;
  p.fadeRing=1;
  if(!p.energy){
    p.exhausted=true;
    p.onTired?.();
  }
  return true;
}

export function effort(p,input,dt){
  p.rest=Math.max(0,p.rest-dt);
  if(!p.rest){
    p.energy=Math.min(feel.capacity,p.energy+dt*feel.capacity/feel.regenTime);
    if(p.energy>=feel.capacity/2)p.exhausted=false;
    if(p.energy===feel.capacity)p.fadeRing=Math.max(0,p.fadeRing-dt*2);
  }
  // Ett kort tryck räknas vid släpp. I vatten används samma knapp för dykning.
  let tap=false;
  if(input.dodge)p.runPressed=true;
  if(input.diveHeld)p.runHold+=dt;
  else{
    tap=p.runPressed&&p.runHold<feel.hold;
    p.runPressed=false;p.runHold=0;
  }
  if(p.swimming){p.runPressed=false;tap=!!input.dodge;}
  p.sprinting=false;
  if(p.wallRun){
    if(!spend(p,feel.wall*dt,true))p.endWallRun();
  }else if(p.state==='move'&&!p.carried&&!p.mount&&!p.heavy&&!p.glide&&!p.prismUp&&!input.shield&&!input.walk&&Math.hypot(input.moveX,input.moveY)>.3){
    if(p.swimming)p.sprinting=!!input.fastSwim&&spend(p,feel.swim*dt,true);
    else if(p.runHold>=feel.hold&&!p.lockTarget)p.sprinting=spend(p,feel.capacity/feel.sprintTime*dt,true);
  }
  return tap;
}

export function energyDisplay(){
  const ring=document.createElement('div'),pos=new THREE.Vector3();
  ring.id='stamina';
  ring.setAttribute('aria-hidden','true');
  ring.style.cssText='position:fixed;z-index:4;pointer-events:none;width:38px;height:38px;transform:translate(-50%,-50%);border-radius:50%;mask:radial-gradient(transparent 46%,black 49% 68%,transparent 71%)';
  document.body.appendChild(ring);
  return (p,camera,hidden)=>{
    pos.copy(p.feet);pos.y+=1.17;pos.project(camera);
    ring.hidden=!!hidden||!p.fadeRing||pos.z>1||pos.z< -1;
    if(ring.hidden)return;
    const c=p.exhausted?'#ff533c':'#95ed64';
    Object.assign(ring.style,{left:(pos.x*.5+.5)*innerWidth+Math.min(76,innerWidth*.13)+'px',top:(.5-pos.y*.5)*innerHeight+'px',
      opacity:String(p.fadeRing),background:'conic-gradient('+c+' '+Math.max(1,p.energy/feel.capacity*100)+'%, #142129ca 0)'});
  };
}

// Vibration är frivillig och kan nekas av webbläsaren.
export function rumble(power,duration){
  try{
    const pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.vibrationActuator);
    pad?.vibrationActuator.playEffect?.('dual-rumble',{
      duration,weakMagnitude:Math.min(1,power+.18),strongMagnitude:power
    })?.catch(()=>{});
  }catch{}
}

// Hela slaget, träffens början och slut, skada, räckvidd, halvvinkel, fart och kostnad.
const swing=(kind,dur,a0,a1,dmg,reach,arc,lunge,cost=0)=>({kind,dur,a0,a1,dmg,reach,arc,lunge,cost});
export const moves={
  sneak:swing('sneak',.48,.13,.26,1,2.15,1,3.1),
  heavy:swing('heavy',.74,.31,.46,3,2.52,1.22,4.7,24),
  spin:swing('spin',.81,.16,.56,3,2.72,Math.PI,1.6,38),
  bash:swing('bash',.41,.11,.21,1,1.33,1.1,5,12),
  sprint:swing('sprint',.58,.12,.34,2,2.48,.93,10),
  plunge:swing('plunge',.54,.085,.38,2,2.12,1.2,3.8),
  rising:swing('rising',.46,.1,.26,2,2.35,1.37,6),
  finish:swing('finish',.65,.24,.39,5,1.85,.85,3.8)
};

// Ett kort klick som redan hunnit släppas får inte gå förlorat.
export function bladeInput(p,input,dt){
  p.follow=Math.max(0,p.follow-dt);
  const ready=p.state==='move'&&!p.autoWalk&&!p.carried&&!p.swimming&&!p.mount&&!p.heavy;
  let request=null;
  if(!ready||input.shield||input.dodge||input.strong||input.cancelCharge)p.charge=0;
  if(input.strong && !p.swimming)request='heavy';
  else if(input.finish)request='finish';
  else if(ready&&input.attackHeld&&!input.shield&&(input.attack||p.charge)){
    p.charge=Math.min(1,p.charge+dt);
  }else if(input.attack||p.charge){
    request=p.charge>=.999?'spin':'light';
    p.charge=0;
  }
  if(request)p.request=request;
  return request ? .25 : Math.max(0,p.attackBuf-dt);
}
