"""Lås kameran på spelplatserna så att två versioner kan jämföras."""
def sites(p,run,shot):
    p.add_style_tag(content='body>*:not(canvas){display:none!important}.hud{display:none!important}')
    run("""r.calm=true; S.preview=true;S.skipOpening=true;hud.begin(true,'new',1);
      S.finishPrologue('saved');S.timers=[];S.cinematic=false;S.fade=null;clock.hour=11;weather.kind='calm';weather.snap();return true""")
    for a,x,z in [('field',2960,-26),('desert',8074,36),('sea',21044,-186),('frost',26049,88)]:
        print(run(f"""const a=A.activate('{a}'),x={x},z={z},y=W['{a}'].H(x,z); P.revive(new THREE.Vector3(x,y+.2,z+5),Math.PI);rig.snap(P);step(8);
        window.testAim=new THREE.Vector3(x,y+1.23,z);return Promise.all([a.ready,a.recruit]).then(()=>[x,y,z])"""))
        shot(a,"P.model.root.visible=false;r.combat.hintMarker.visible=false;C.position.copy(testAim).add(new THREE.Vector3(2.4,1.3,5.3));C.lookAt(testAim);C.fov=46;C.updateProjectionMatrix();C.updateMatrixWorld(true);post.render(scene,C)")
    for i,area in enumerate(['bfurnace','pbarque','nhall','shall','tdeep','flab','ohall']):
        print(area,run(f"const a=A.activate('{area}');return Object.entries(a.entries).map(([k,e])=>[k,e.pos.toArray(),e.facing])"))
