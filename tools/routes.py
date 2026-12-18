"""Läs ut den byggda rumsgrafen. En förbindelse bevisar inte att spelaren löst låset."""
def routes(run):
    result=run("""S.preview=true;S.skipOpening=true;hud.begin(true,'new',1);
      S.finishPrologue('saved');S.timers=[];S.cinematic=false;S.fade=null;
      const out=[];
      for(const [id,d] of Object.entries(W.dungeons)){
        const ids=Object.keys(A.list).filter(k=>W.dungeonAt(k)===d);
        const chain=[];
        for(const a of ids){
          const area=A.get(a),w=d.wingAt(a);
          const exits=area.exits.filter(e=>ids.includes(e.to)).map(e=>[e.to,e.entry,!!A.get(e.to).entries[e.entry]]);
          chain.push({id:a,exits,rooms:Object.keys(w?.rooms||{}).length,
            doors:Object.values(w?.doors||{}).filter(x=>x.type!=='open').length,
            foes:r.enemies.list.filter(e=>e.area===a).length});
        }
        out.push([id,chain]);
      }
      return out""")
    for name,chain in result:
        seen={chain[0]['id']}
        for _ in chain:
            for a in chain:
                if a['id'] not in seen:continue
                for target,entry,ok in a['exits']:
                    assert ok,(name,target,entry)
                    seen.add(target)
        assert len(seen)==len(chain),(name,seen,chain)
        rooms=sum(a['rooms'] for a in chain)+{'bastion':11,'pyramid':9}.get(name,0)
        doors=sum(a['doors'] for a in chain)
        foes=sum(a['foes'] for a in chain)
        print(name,sorted(seen),rooms,doors,foes,'min',round((55*rooms+55*doors+17*foes+600)/60,1))
    print('Lopp',run("""const a=A.activate('field'),g=r.goat;
      P.revive(a.entry('south').pos,Math.PI);g.give();
      g.placeAt('field',P.feet,Math.PI);g.mount();if(!P.mount)throw Error('Grumble');
      for(const [u,z] of [[0,182],[-8,150],[-14,110],[-6,70],[10,40],[12,0],[4,-40]]){
        P.teleport(new THREE.Vector3(u+3000,W.field.H(u+3000,z),z));A.update(42,.2);
      }
      if(!S.state.bestRace)throw Error('Mållinje');
      return true"""))
