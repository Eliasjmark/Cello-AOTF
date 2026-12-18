import * as narration from './voices.js';
// Filmens klocka är spelklockan. En bild kan äga en del av tiden, aldrig ett spelarval.
// En annan ö visas genom synlighet, utan att byta kollisionsträd, utlösa dörrar eller spara.
import { iceCrown, vision, rescue } from './visions.js';
import * as THREE from 'three';
import { streamArea } from './surfaces.js';
import { buildItem } from './items.js';
import { opening, village, finale, bossShots, relicShots, landscapes } from './sequences.js';

export const V=(...xyz)=>new THREE.Vector3(...xyz);
const ease=x=>x*x*(3-2*x);
const path=points=>new THREE.CatmullRomCurve3(points.map(p=>p.isVector3?p.clone():V(...p)));
const hues={save:0xffc583,fight:0xff5022,spare:0xa1ffe6,slay:0xff6a33,free:0x58ffff,pearl:0xb239ff,trust:0x75ff91,refuse:0x839dff,shatter:0xffdf80,take:0xb652ff};
const dynNames=['Hrungnir','Apophis','Ammit','Typhon','Ketos','Thrym','Kronos','Loki'];
export class Cinema {
  constructor(story) {
    this.s=story;
    this.camera=story.rig.camera;
    this.oldFov=this.camera.fov;
    this.time=0;
    this.props=new THREE.Group();
    story.scene.add(this.props);
    this.artifacts={};
    const root=document.createElement('section');
    root.id='film';
    root.hidden=true;
    root.innerHTML='<div id="film-title"></div><div id="film-line" aria-live="polite"><b></b><span></span></div><div id="film-keys"><button>Enter · Next</button><button>Esc · Skip</button></div>';
    document.body.appendChild(root);
    this.ui=root;
    const [next,skip]=root.querySelectorAll('button');
    next.onclick=()=>this.next();
    skip.onclick=()=>this.skip();
    this.label=root.querySelector('#film-title');
    this.who=root.querySelector('b');
    this.line=root.querySelector('span');
    document.addEventListener('keydown',e=>{
      if(!this.active||!['Escape','Enter','Space'].includes(e.code))return;
      if(this.isChoice&&e.code!=='Escape')return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if(!e.repeat) e.code==='Escape'?this.skip():this.next();
    },true);
    story.dialog.film=this;
  }
  get active(){return !!(this.sequence||this.conversation);}
  get isChoice(){const d=this.s.dialog;return !!d.steps?.[d.i]?.choices;}
  begin(){
    this.returning=null;
    this.ui.hidden=false;
    this.s.hud.el.card.classList.remove('show');
    document.body.classList.add('in-film');
    this.s.hud.setLetterbox(true);
    this.s.hud.el.caption.classList.remove('show');
    this.s.rig.trauma=0;
  }
  setView(id) {
    const s=this.s, a=s.areas.get(id);
    if(this.other===a)return;
    if(this.other)this.other.root.visible=false;
    this.other=a&&a!==s.areas.cur?a:undefined;
    s.areas.cur.root.visible=!this.other;
    if(this.other){
      this.other.root.visible=true;
      this.other.ready=streamArea(this.other.root);
    }
  }
  play(name,shots,done,opts={}){
    if(this.sequence)this.finish(false);
    this.begin();
    this.sequence={name,shots,done,opts,index:-1,prior:this.s.cinematic};
    this.s.cinematic=true;
    this.advance();
  }
  advance(){
    const seq=this.sequence;
    if(!seq)return;
    seq.shot?.leave?.();
    const shot=seq.shot=seq.shots[++seq.index];
    if(!shot){this.finish(true);return;}
    seq.t=0;
    seq.cues=(shot.cues||[]).slice();
    this.props.clear();
    this.setView(shot.area);
    this.who.textContent=shot.who||'';
    narration.say(this.s.sfx,shot.who,shot.text);
    this.line.textContent=shot.text||'';
    this.label.textContent=shot.title||'';
    this.ui.dataset.kind=shot.title?'title':'line';
    if(shot.music)this.s.holdMusic(shot.music,1);
    shot.enter?.();
    seq.from=path(shot.from);
    seq.to=path(shot.to);
    this.drawShot(0);
  }
  drawShot(dt) {
    const q=this.sequence,a=q.shot;
    q.t+=dt;
    const f=Math.min(1,q.t/a.length),k=ease(f)*.72+.28*f;
    while(q.cues.length&&q.cues[0][0]<=q.t)q.cues.shift()[1]();
    const pos=q.from.getPoint(k),look=q.to.getPoint(k);
    a.act?.(k,q.t,pos,look);
    const [wide,narrow=wide]=a.lens||[54,46];
    this.frame(pos,look,wide+(narrow-wide)*k,a.focus?THREE.MathUtils.lerp(...a.focus,k):undefined);
    if(f>=1&&(!narration.pending()||window.__realm?.calm||q.t>a.length+20))this.advance();
  }
  frame(pos,look,lens,focus) {
    const cam=this.camera;
    cam.fov=lens;
    cam.updateProjectionMatrix();
    cam.userData.focus=focus??pos.distanceTo(look);
    this.s.rig.cinematic={pos,look,cut:true,film:true};
  }
  finish(run) {
    const q=this.sequence;
    if(!q)return;
    narration.stop();
    this.sequence=null;
    this.s.cinematic=q.prior;
    q.opts.cleanup?.();
    if(!this.conversation)this.clear();
    if(run)q.done?.();
  }
  clear(){
    this.setView(null);
    this.props.clear();
    this.ui.hidden=true;
    this.label.textContent=this.line.textContent=this.who.textContent='';
    document.body.classList.remove('in-film','film-dialog','film-choice');
    if(this.s.rig.cinematic?.film)this.s.rig.cinematic=null;
    const c=this.camera;
    if(c.fov!==this.oldFov){
      this.returning={t:0,p:c.position.clone(),q:c.quaternion.clone(),fov:c.fov};
      c.fov=this.oldFov;
      c.updateProjectionMatrix();
    }
    c.userData.focus=0;
  }
  cancel(){
    this.conversation=null;
    if(this.sequence)this.finish(false);
    this.clear();
    this.returning=null;
  }
  // Den vanliga kameran kollar väggar under hela återgången.
  returnCamera(dt){
    const c=this.camera,b=this.returning;
    if(!b)return;
    if(this.active||this.s.rig.cinematic||c.position.distanceTo(b.p)>13)b.t=1;
    const f=ease(Math.min(1,b.t+=dt*1.65));
    c.position.lerp(b.p,1-f);
    c.quaternion.slerp(b.q,1-f);
    c.fov=b.fov+(this.oldFov-b.fov)*f;
    c.updateProjectionMatrix();
    if(f>=1)this.returning=null;
  }
  next(){
    if(this.isChoice)return;
    if(this.sequence)this.advance();
    else if(this.conversation)this.s.dialog.advance();
  }
  skip(){
    if(this.isChoice)return;
    if(this.sequence){this.finish(true);return;}
    const d=this.s.dialog, convo=this.conversation;
    // Steg med sidoeffekter körs i ordning. Gå aldrig in i nästa samtal eller förbi en fråga.
    while(convo&&this.conversation===convo&&d.active&&!this.isChoice)d.advance();
  }
  handle(inp){
    if(!this.active)return false;
    if(inp.cancel){this.skip();return true;}
    if(inp.confirm&&!this.isChoice){this.next();return true;}
    return false;
  }
  startConversation(d){
    const n=d.focus?.id, s=this.s;
    if(!(['lyra','maren'].includes(n)||d.steps.some(a=>dynNames.includes(a.who)||(a.choices?.length===2&&a.choices.every(c=>Object.hasOwn(hues,c.id))))||
      (s.cinematic&&d.steps.some(a=>a.who==='Seren'||a.who==='Vane'))))return;
    if(this.sequence)this.finish(true);
    this.begin();
    this.conversation={d,prior:s.rig.cinematic,actor:d.focus,crown:d.steps.some(a=>a.choices?.some(c=>c.id==='shatter'))};
    document.body.classList.add('film-dialog');
  }
  endConversation(){
    if(!this.conversation)return;
    const prev=this.conversation.prior;
    if(this.conversation.actor)this.conversation.actor.silent=false;
    this.conversation=null;
    this.clear();
    if(prev&&!prev.film)this.s.rig.cinematic=prev;
  }
  chosen(id){
    if(!this.conversation)return;
    const s=this.s,tint=hues[id];
    if(!tint)return;
    const p=s.player.feet.clone().add(V(0,1.1,0));
    s.lights.flash(p,tint,10,5,1.1);
    s.fx.burst('spark',p,14,tint);
    this.conversation.choice=id;this.conversation.since=this.time;
  }
  lineChange(line){
    if(!this.conversation)return;
    this.conversation.t=0;
    this.props.clear();
    if(this.conversation.actor)this.conversation.actor.silent=!!line.choices;
    document.body.classList.toggle('film-choice',!!line.choices);
    if(!line.choices){
      this.s.dialog.el.text.textContent=line.text;
      this.s.dialog.shown=line.text.length;
    }
  }
  dialogShot(dt){
    const s=this.s,d=s.dialog,c=this.conversation,actor=c.actor,step=d.steps[d.i];
    if(!step)return;
    c.t+=dt;
    const t=c.t,k=1-Math.exp(-t*.4),p=s.player.feet;
    if(step.rescue&&s.chronicle?.raid&&s.chronicle.folk.npcs.seren){
      rescue(this,s.chronicle.folk.npcs.seren,s.chronicle.raidTitan,t,c);
      return;
    }
    if(step.vision){vision(this,step.vision,t);return;}
    if(c.crown&&(d.i<2||this.isChoice||c.choice)){
      iceCrown(this,p,s.player.facing,c.choice?this.time-c.since:t,c.choice);
      return;
    }
    if(actor?.id==='lyra'&&/the old stones|relics that|shard of Thor/i.test(step.text||'')){
      const north=/old stones/.test(step.text);
      const center=north?V(0,2.1,-103):V(0,3,-102);
      if(!north)this.prop('hammer',center,2.1,t);
      this.frame(center.clone().add(V(1.9-k,.45, north?6:2.55)),center,47-k*4);
      return;
    }
    if(actor?.pos) {
      const lying=actor.pose==='lie', hurt=actor.pose==='hurt';
      const target=actor.pos.clone().add(V(0,lying?.48:hurt?.86:actor.id==='lyra'?1.5:1.36,0));
      if(hurt){
        actor.model.head.getWorldPosition(target);
        target.y+=.093;target.z+=.32;
      }
      const hero=p.clone().add(V(0,1.4,0));
      const axis=hero.clone().sub(target).setY(0).normalize(),side=V(axis.z,0,-axis.x);
      const reverse=!this.isChoice&&d.i%3===2;
      if(c.t===dt && (actor.id==='maren'||actor.id==='lyra')){
        const key=target.clone().addScaledVector(axis,1.42).addScaledVector(side,-.81);
        key.y+=.59;
        s.lights.flash(key,0xffbc8c,3.8,4.2,6.1);
      }
      const focus=reverse?hero:target;
      const size=this.isChoice?3.3:lying?2.65:hurt?1.68:2.05;
      const pos=focus.clone().addScaledVector(axis,(reverse?-1:1)*(size-.3*k)).addScaledVector(side,(this.isChoice?2.65:1.08));
      pos.y+=(hurt||lying?.59:.12)+.09*(1-k);
      if(hurt&&!reverse&&!this.isChoice)pos.copy(target).add(V(1.45-.21*k,1.25,1.04));
      if(this.isChoice)target.lerp(hero,.5);
      this.frame(pos,focus,47-4*k);
      if(actor.model?.head&&!lying){
        actor.model.head.rotation.x+=Math.sin(t*5)*.043*Math.exp(-t);
        if(actor.model.armR&&!hurt)actor.model.armR.rotation.z-=.026*(1+Math.sin(t*3));
      }
      return;
    }
    const raid=s.chronicle?.raid;
    const titan=raid&&s.chronicle.raidTitan;
    const b=this.boss;
    const object=titan||((b&&b.area===s.areas.id&&b.actor.state!=='gone')?b.actor:null);
    if(object?.pos&&d.i%3!==1&&!this.isChoice&&object.pos.distanceTo(p)<60){
      const look=object.pos.clone().add(V(0,titan?4:b.height*.6,0));
      const eye=p.clone().add(V(1.15,1.55,1.2));
      this.frame(eye.lerp(look,.14+k*.15),look,47-7*k);
    }else{
      const look=p.clone().add(V(0,1.24,0)),a=s.player.facing-.6+k*.25;
      this.frame(look.clone().add(V(Math.sin(a)*2.5,.1,Math.cos(a)*2.5)),look,45-4*k);
    }
  }
  prop(kind,pos,scale,t){
    const obj=this.artifacts[kind]??=buildItem(kind);
    if(!obj.parent)this.props.add(obj);
    obj.scale.setScalar(scale);
    obj.position.copy(pos);
    obj.position.y+=Math.sin(t*2.2)*.07;
    obj.rotation.y=t*.85;
    return obj;
  }
  update(dt){
    this.time+=dt;
    // Före stormen är byn ännu tyst i tillbakablicken.
    if(this.sequence?.name==='opening'){
      const early=this.sequence.index<6;
      for(const fire of this.s.world.villageFires)fire.group.visible=!early;
      this.s.titan.model.root.visible=!early;
    }
    if(this.sequence)this.drawShot(dt);
    else if(this.conversation)this.dialogShot(dt);
  }
  opening(){opening(this);}
  village(){village(this);}
  bossScene(actor,name,subtitle,dying=false){bossShots(this,actor,name,subtitle,dying);}
  relic(kind,done){return relicShots(this,kind,done);}
  ending(pages,credits){finale(this,pages,credits);}
  journey(t){
    const shot=landscapes[Math.floor(t/7)%landscapes.length];
    this.setView(shot[0]);
    const p=V(...shot[1]),look=V(...shot[2]);
    this.frame(p.lerp(look,(t%7)*.024),look,54);
  }
}
