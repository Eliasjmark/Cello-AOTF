"""Kontrollera portaler och båda vågorna med riktiga övergångar och simulerade slutträffar."""
def trials(run,shot):
    run("""r.calm=true; S.skipOpening=true;hud.begin(true,'new',1);S.finishPrologue('saved');S.timers=[];S.cinematic=false;S.fade=null;
    for(const k of ['hammer','prism','sandals','trident','mask','scales'])S.state.items[k]=true;
    window.go=(it)=>{
      if(!it?.ok())throw Error('Utebliven interaktion '+A.id);
      const at=it.pos().clone();at.y=A.cur.entry(S.state.entry).pos.y;at.z+=at.z<0?1.31:-1.31;
      P.teleport(at);P.state='move';P.grounded=true;S.combat.unlock(true);
      S.update(1/30,{interact:true});
      if(S.fade)step(56);
    };
    window.finishEnemy=e=>{const hit=e.hurt(999,P.feet,{director:r.enemies,player:P,sfx:r.sfx,fx:r.fx,kind:'heavy',unblockable:true});
    if(hit!=='killed')throw Error('Träff '+hit+' '+e.state)};
    return true""")
    for i in range(7):
        a=run("""const v=S.expeditions.trials[%s];
        S.enterArea(v.base,v.key,{walk:false});P.autoWalk=null;step(5);v.listed.run();step(58);
        return [A.id,S.state.entry,P.grounded]""" % i)
        print(i,a)
        assert a==['trial'+str(i+1),'room0',True],a
        if not i:shot('seals')
        result=run("""const v=S.expeditions.trials[%s],id=v.a.id,s=S.state.trials[id];
          const find=text=>S.interactions.find(it=>it.area===id&&it.label===text&&Math.abs(it.pos().z-v.a.entry(S.state.entry).pos.z+6.6)<10);
          const touch=k=>go(v.switches.find(it=>it.label().toLowerCase().startsWith(k+' ')));
          touch(v.sequence[0]==='hammer'?'prism':'hammer');
          if(s.step!==0)throw Error('Fel symbol godtogs');
          for(const k of v.sequence)touch(k);
          if(s.step!==v.sequence.length)throw Error('Sigill '+s.step+' '+S.prompt?.label);
          go(find('Next chamber'));step(22);
          if(S.state.entry!=='room1')throw Error('Första porten '+S.state.entry);
          for(let k=0;k<2;k++){
            const party=v.party.filter(e=>e.wave===k);
            if(!party.every(e=>e.targetable))throw Error('Våg '+k+' '+party.map(e=>e.state));
            party.forEach(finishEnemy);step(60);
            if(s.wave!==k+1)throw Error('Nyckel '+s.wave);
          }
          go(find('Next chamber'));step(4);
          if(S.state.entry!=='room2')throw Error('Andra porten');
          const n=Number(id.slice(-1))-1;
          const plate=(j,heavy=false,prism=false,dash=false)=>{
            P.teleport(v.plates[j].position);P.heavy=heavy;P.prismUp=prism;P.swift=n===3;P.state=dash?'dash':'move';
            A.update(1,.01);P.state='move';P.heavy=P.prismUp=P.swift=false;
          };
          if(n>=5){
            P.teleport(v.plates[1].position);P.facing=-Math.PI/2;r.shadow.clear();r.shadow.cast(id);
            for(let k=0;k<32;k++)r.shadow.update(1/30,id);
            if(!r.shadow.active)throw Error('Skugga '+r.shadow.state);
          }
          r.realm.dead=n===2;plate(0,n===0,n===1,n===4);
          r.realm.dead=false;
          if(n===6)plate(1,false,false,true);
          plate(1,[0,1,4,6].includes(n),[2,5].includes(n));r.shadow.clear();
          if(!s.vault)throw Error('Valv '+id);
          go(S.interactions.find(it=>it.area===id&&typeof it.label==='function'&&it.label()==='Use the vault key'));if(!S.state.opened[id])throw Error('Belöning');
          go(find('Return to the passage'));return [A.id===v.base,P.grounded,s.wave]""" % i)
        print('Utgång',result)
        assert result==[True,True,2]
    print('Jakter',run("""const list=S.expeditions.hunters;const n=S.state.hearts;
      for(const [i,e] of list.entries()){
        A.activate(e.area);P.revive(e.home.clone().add(new THREE.Vector3(0,.15,2)),0);step(10);
        if(!e.targetable)throw Error(e.bossName+' '+e.state);
        finishEnemy(e);
        A.activate(e.area);
        if(e.targetable||!S.state.opened['hunt'+i])throw Error('Dubbel belöning');
      }
      if(S.state.hearts!==n+1)throw Error('Hjärtbitar');
      return list.map(e=>e.bossName)"""))
    print('Ruiner och fiske',run("""const {ruins,pools}=S.expeditions;const sites=[];
      for(const {pos,it,key} of ruins){
        A.activate(it.area);
        const y=S.groundAt(pos.x,pos.y,pos.z);
        if(y==null||Math.abs(y-pos.y)>1.3)throw Error('Mark '+key+' '+y+' '+pos.y);
        P.revive(pos,0);P.grounded=true;
        S.update(1/30,{interact:true});
        if(!S.state.opened[key]||it.ok())throw Error('Fragment '+key);
        sites.push(key);
      }
      for(const {pos,it} of pools){
        A.activate(it.area);P.revive(pos,0);S.state.shards=0;it.run();
        for(let i=0;i<42&&it.label()!=='Reel in!';i++)A.update(i*.1,.1);
        it.run();
        if(!S.state.shards)throw Error('Fiske '+it.area);
      }
      return [sites.length,pools.length]"""))
    print('Sparfil',run("""S.enterArea('trial7','room2',{walk:false});S.save(true);
        const data=JSON.parse(localStorage.getItem('cello-ashes-of-the-fallen:save:1'));
        S.loadGame(data);step(28);
        if(data.v!==2||A.id!=='trial7'||!S.state.opened.trial7||!S.state.opened.hunt3||!P.grounded)throw Error('Laddning');
        return [A.id,S.state.entry,S.state.pieces,S.state.hearts]"""))
    print('Kartor',run("""return import('./src/map.js').then(({MapView})=>{
      const c=document.createElement('canvas');c.style='width:640px;height:370px';document.body.append(c);
      const m=new MapView(c);
      for(const v of S.expeditions.trials){
        A.activate(v.base);const d=W.dungeonAt(v.base),w=d.wingAt(v.base);
        P.revive(A.cur.entry(v.key).pos,0);m.drawWing(w,d,P);A.activate(v.a.id);m.drawArea(A,S,P);
      }
      c.remove();return true;})"""))
