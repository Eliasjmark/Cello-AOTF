"""Kontrollera Cellos rigg vid modellbyte, försvar och en simulerad avsats."""
def rig_test(run):
    result=run("""S.preview=true;S.skipOpening=true;hud.begin(true,'new',1);
      const m=P.model, mesh=m.skinned;
      const levels=[1,7,14,1].map(d=>{
        m.detail(d,2);
        return mesh.geometry.index.count/3
      });
      const tex=mesh.material;
      const maps=[tex.map,tex.normalMap,tex.roughnessMap,tex.metalnessMap,tex.aoMap];
      return [levels,maps.map(t=>[t.image.width,t.image.height]),mesh.skeleton.bones.length,
        mesh.material.map===title.heroMesh.material.map,!!mesh.geometry.attributes.tangent];""")
    print('Kropp, kartor, ben, delad titelatlas, tangenter',result)
    levels,sizes,bones,shared,tangents=result
    assert levels[0]==levels[3] and levels[0]>levels[1]>levels[2]>5000
    assert sizes==[[2048,2048]]*5 and bones==9 and shared and tangents
    rig=run("""place('home','start');P.facing=0;P.vel.set(0,0,0);P.grounded=true;P.state='move';
      const m=P.model,h=m.skinned.skeleton.getBoneByName('handL'),
        hand=new THREE.Vector3(),disc=new THREE.Vector3(),height=.075;
      const world=P.world;
      try{
        P.world={rayIntersect(ray){const up=ray.origin.x<P.feet.x;return {distance:.22-(up?height:0),triangle:{getNormal(n){return n.set(0,1,0)}}}}};
        const ds=[];
        for(const guard of [false,true,false]){
          P.shielding=guard;
          for(let i=0;i<55;i++)P.animate(1/60);
          m.root.updateMatrixWorld(true);
          ds.push(h.getWorldPosition(hand).distanceTo(m.shieldMesh.getWorldPosition(disc)));
        }
        const foot=o=>o.getWorldPosition(new THREE.Vector3()).y;
        return [ds,foot(m.footL)-foot(m.footR),m.kneeL.rotation.x,m.kneeR.rotation.x];
      }finally{P.world=world}""")
    print('Avstånd mellan näve och sköldcentrum, höjdskillnad, knävinklar',rig)
    distances,delta,left,right=rig
    assert all(.04<d<.16 for d in distances) and abs(distances[0]-distances[2])<.001
    assert .05<delta<.10 and left>right+.2
