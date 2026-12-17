"""Låt spelaren gå en kort sträcka framåt från varje ingång utan att utlösa berättelsen."""
def walk(run):
    ids=run("""S.preview=true;S.skipOpening=true;hud.begin(true,'new',1);S.finishPrologue('saved');
        S.timers=[];W.paths.north.raise(true);return Object.keys(A.list)""")
    issues=[]
    count=0
    for area in ids:
        result=run("""const a=A.activate('%s'), samples=[];
          for(const [name,e] of Object.entries(a.entries)){
            P.revive(e.pos,e.facing);
            P.canSwim=true;
            const walk=(n,axis)=>{for(let j=0;j<n;j++)
              P.update(1/60,{...r.input.empty,moveX:0,moveY:axis},e.facing+Math.PI)};
            walk(25,0);
            const start=P.grounded||P.swimming;
            const from=P.feet.clone();
            walk(14,.56);walk(20,0);
            const dist=from.distanceTo(P.feet);
            samples.push([name,start,P.grounded||P.swimming,Number(dist.toFixed(2)),Number((P.feet.y-e.pos.y).toFixed(2))]);
          }
          return samples"""%area)
        print(area,result,flush=True)
        for row in result:
            count+=1
            if not row[1] or not row[2] or row[3]<.08 or abs(row[4])>1.55:issues.append([area,row])
    print('Ingångar',count,'Avvikelser',issues)
    assert not issues,issues
