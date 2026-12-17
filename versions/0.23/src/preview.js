// En separat provspelning från adressfältet. Inga sparplatser eller senast valda fil skrivs här.
const giants={
  hrungnir:['bastion','Hrungnir','The giant with a heart of stone'],
  apophis:['pyramid','Apophis','The serpent of endless night'],
  ammit:['nthrone','Ammit','Devourer of hearts'],
  typhon:['scrown','Typhon','The titan in the wind'],
  ketos:['tthrone','Ketos','The drowned beast of the sea god'],
  thrym:['fthrone','Thrym','King of the frost giants, ridden by Kronos'],
  kronos:['othrone','Kronos','King of the Titans, Lord of Time']
};
export function preview(r,key,shot=0){
  const {story:s,areas,player:p,hud,film,world:w,rig}=r;
  const endings=['dawn','ashes','crowned'],relics=['hammer','scales','prism','trident','sandals','mask'];
  if(![...Object.keys(giants),...relics,...endings,'opening','hollowbrook','maren','aetheria','lyra','willowmere'].includes(key))return;
  if(hud.started)return;
  s.preview=true;
  s.skipOpening=key!=='opening';
  hud.begin(true,'new',1);
  function stage(id,entry){
    const a=areas.activate(id),e=a.entry(entry);
    p.revive(e.pos,e.facing);rig.snap(p);
    s.state.area=id;
    s.timers=[];
  }
  if(key!=='opening'){
    stage('village','south');
    if(key==='hollowbrook'){
      p.teleport(p.feet.clone().set(0,.1,32));
      s.villageReveal();
    }else if(key==='maren'){
      s.phase='prologue';p.teleport(s.npcs.maren.pos.clone().add(new r.THREE.Vector3(0,0,1.45)));
      s.talkMarenPrologue();
    }else if(key==='aetheria'){
      s.startCarry();p.teleport(areas.cur.entry('aetheria').pos);
    }else{
      s.finishPrologue('saved');
      stage('village','aetheria');
      if(key==='lyra'){p.teleport(s.npcs.lyra.pos.clone().add(new r.THREE.Vector3(1,0,1)));s.talkLyra();}
      if(key==='willowmere'){stage('willowmere','west');r.chronicle.startRaid();}
      if(relics.includes(key))s.itemGet(key);
      if(endings.includes(key)){
        stage('othrone','entrance');
        s.state.choice5=key==='crowned'?'taken':'shattered';s.state.karma=key==='dawn'?3:-1;
        r.othrysStory.startEnding();
      }
      if(giants[key]){
        const [area,name,sub]=giants[key];
        stage(area,'entrance');
        const dg=w.dungeonAt(area),wing=dg.wingAt(area);
        const actor=wing?.[key]||wing?.bosses[0]||dg.boss;
        const center=actor.center||actor.home||actor.pos;
        p.teleport(center.clone().add(new r.THREE.Vector3(0,.15,6)));
        p.invuln=60;
        if(wing)wing.bossFight=true;else dg.trap='boss';
        actor.wake();
        film.bossScene(actor,name,sub);
      }
    }
  }
  for(let i=0;i<shot&&film.sequence&&film.sequence.index<film.sequence.shots.length-1;i++)film.advance();
}
