"""Lås kameran, ljuset och animationstiden för figurproverna. Använd inga särskilda fotolampor."""
import os
def portraits(p,run,shot):
    shot('title','title.t=4;title.update(0);title.render()')
    p.add_style_tag(content='body>*:not(canvas){display:none!important}.hud{display:none!important}')
    run("""r.calm=true; S.preview=true;S.skipOpening=true;hud.begin(true,'new',1);
      S.finishPrologue('saved');S.timers=[];S.cinematic=false;S.fade=null;clock.hour=10.6;weather.kind='calm';weather.snap();
      place('home','start');P.facing=.05;rig.snap(P);step(32);return A.cur.ready.then(()=>true)""")
    def portrait(name,at,offset,angle,fov,setup=''):
        js=setup+f"""
        const aim={at},off=new THREE.Vector3(...{offset}),pos=aim.clone().add(off);
        C.position.copy(pos);C.lookAt(aim);C.fov={fov};C.updateProjectionMatrix();C.updateMatrixWorld(true);
        P.model.root.visible={str(name not in ('maren','lyra','ash','hrungnir','hall','grumble')).lower()};
        post.render(scene,C)"""
        shot(name,js)
    print(run("return [P.model.head.getWorldPosition(new THREE.Vector3()).toArray(),P.feet.toArray(),P.model.root.scale.toArray(),P.model.skinned?.geometry.index.count/3]"))
    portrait('face','P.feet.clone().add(new THREE.Vector3(.025,1.43,.04))',[.17,.02,.68],0,32)
    portrait('hero','P.feet.clone().add(new THREE.Vector3(0,.84,0))',[-.88,.17,2.9],0,37)
    print('Synliga trianglar',run("""const m=P.model;return [1,7,14].map(d=>{m.detail?.(d,2);let n=0;m.root.traverseVisible(o=>{if(o.isMesh)n+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3});return [d,n,m.skinned.geometry.index.count/3]})"""))
    run('P.model.detail?.(1,2)')
    portrait('back','P.feet.clone().add(new THREE.Vector3(0,.98,0))',[-1,.32,-1.75],0,39)
    portrait('run','P.feet.clone().add(new THREE.Vector3(0,.82,0))',[2.49,.18,1.4],0,40,"P.facing=.1;P.anim.phase=.48;P.vel.set(0,0,6.9);P.grounded=true;for(let i=0;i<18;i++)P.animate(1/60);")
    assert run("return P.anim.run>.6 && Math.abs(P.model.legL.rotation.x-P.model.legR.rotation.x)>.4")
    if os.getenv('HERO'):return
    portrait('grumble','P.feet.clone().add(new THREE.Vector3(0,1.03,.22))',[2.61,.34,2.56],0,38,
      """const g=S.goat.model.root;A.cur.root.add(g);g.visible=true;g.position.copy(P.feet);g.rotation.set(0,0,0);""")
    run('S.goat.model.root.visible=false')
    run("""place('village','aetheria');P.vel.set(0,0,0);step(43);return A.cur.ready.then(()=>true)""")
    for who in ['maren','lyra']:
        portrait(who,'P.feet.clone().add(new THREE.Vector3(0,1.40,0))',[.21,.06,1.35],0,38,
         f"const n=S.npcs.{who};n.place(P.feet.clone(),.04,'stand');n.setVisible(true);for(let i=0;i<55;i++)n.update(1/60,P,S.groundAt);n.model.root.visible=true;")
        run(f'S.npcs.{who}.model.root.visible=false')
    portrait('ash','P.feet.clone().add(new THREE.Vector3(0,1.18,0))',[-1.25,.25,3.8],0,40,
      """const e=r.enemies.list.find(e=>e.model.armR&&e.kind==='askling')||r.enemies.list[0];console.log(e.kind);A.cur.root.add(e.model.root);e.pos.copy(P.feet);e.facing=0;e.state='idle';e.animate(.02);e.model.root.visible=true;""")
    run("""const a=place('bdepths','entrance');P.teleport(new THREE.Vector3(a.entry('entrance').pos.x,0,-6));step(15);return a.ready.then(()=>true)""")
    portrait('hall','new THREE.Vector3(P.feet.x,2,-20)',[1.2,.7,15],0,64)
    run("""place('bastion','entrance');step(15);return A.cur.ready.then(()=>true)""")
    run("""P.teleport(new THREE.Vector3(0,0,-207));step(74);""")
    portrait('hrungnir','b.pos.clone().add(new THREE.Vector3(0,3.3,0))',[2,1.03,10.05],0,44,"const b=r.bastion.boss;r.bastion.D.visible=true;b.model.root.visible=true;")
