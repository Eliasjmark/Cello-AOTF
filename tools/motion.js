// Spela upp rörelser med fasta tidssteg, även vid långsam mjukvarurendering.
function prepare(stage){
  if(stage===9){
    P.teleport(V(1,W.home.H(1,98),98));P.facing=Math.PI;rig.snap(P);step(6);
    window.action=n=>r.tick(1/60,{shield:n<190,moveY:n<100?1:n<181?-1:0});
    window.view=a=>[a.add(V(0,0,-.55)),V(-3.92,.8,1.31)];return;
  }
  if(stage===8){
    place("bastion","entrance");P.teleport(V(0,0,-207));step(74);
    const b=r.bastion.boss,g=r.bastion.game;r.bastion.D.visible=true;
    b.reset();b.phase=2;b.state="fight";b.cooldown=0;
    P.teleport(b.pos.clone().add(V(0,0,6)));P.facing=Math.PI;P.invuln=0;
    b.attack={kind:"slam",t:0,wind:.87,target:P.feet.clone(),hit:false};
    window.action=n=>{P.update(1/60,{...r.input.empty,moveX:n>30&&n<70?1:n>98&&n<152?-1:0,dodge:n===38||n===106},0);b.update(1/60,g);r.fx.update(1/60,P)};
    window.view=()=>[b.pos.clone().add(V(0,2.4,2.8)),V(6,2.45,12)];return;
  }
  if(stage===7){
    const c=W.home.course;P.teleport(V(c.x,W.home.H(c.x,103),103));P.facing=Math.PI;rig.snap(P);step(6);
    window.action=n=>r.tick(1/60,{moveY:n<153?1:0,diveHeld:n<67,dodge:n===0,slide:n===29,walk:n>=144});
    window.view=a=>[a,V(4.4,.74,1.75)];return;
  }
  if(stage===5||stage===6){
    const director=r.enemies;
    director.active=true;
    const foes=director.list.filter(e=>e.model.armR&&e.kind==='askling'&&!e.reserve).slice(0,stage===5?1:5);
    director.list=foes;
    if(stage===6&&foes.length!==5)throw Error('Behöver fem asklingar');
    if(!foes.length)throw Error('Saknar askling');
    foes.forEach((e,i)=>{
      e.reset();e.area=A.id;e.group='practice';
      e.pos.copy(at).add([V(0,0,-1.7),V(0,0,1.95),V(2.4,0,-1),V(-2.2,0,1.2),V(-2.8,0,-2.5)][i]);
      e.home.copy(e.pos);e.cooldown=0;e.facing=Math.atan2(at.x-e.pos.x,at.z-e.pos.z);
      e.setState('chase');e.hp=8;
      A.cur.root.add(e.model.root);e.animate(.02);e.model.root.visible=true;
    });
    window.action=n=>r.tick(1/60,{shield:n>=36&&n<60,attack:n===68||n===96,dodge:n===144});
    if(stage===6)window.action=n=>r.tick(1/60,{attack:n===0,attackHeld:n<67,dodge:n===135,moveX:n>=130&&n<153?1:0});
    window.view=a=>[a.add(V(0,0,-.7)),stage===5?V(4.5,.73,1.2):V(7,4.4,4)];
    return;
  }
  if(stage===3||stage===4){
    P.teleport(W.home.dummy.clone().add(V(0,0,1.65)));P.facing=Math.PI;step(5);
    window.action=n=>r.tick(1/60,{attack:[8,18,32,74,97,125].includes(n)});
    if(stage===4)window.action=n=>r.tick(1/60,{strong:n===9,attack:[67,205,252].includes(n),attackHeld:n>=67&&n<136,shield:n>197&&n<215});
    window.view=(a)=>[a.add(V(0,0,-.7)),V(3.9,.45,1.2)];return;
  }
  window.action=n=>r.tick(1/60,{moveY:n<45?1:n<64?-1:1,jump:n===71,jumpHeld:n>=71&&n<114,dodge:n===105});
}
