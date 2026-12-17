"""Kör mot en lokal webbserver med Python, Playwright och Chromium."""
import os,sys,pathlib,shutil,json
from playwright.sync_api import sync_playwright
url=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8080/'
stage=int(sys.argv[2]);out=pathlib.Path("rorelse"+str(stage))
out.mkdir(exist_ok=True,parents=True)
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which("chromium"),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport=dict(width=512,height=288))
 def error(x):
    print(x,flush=True)
    errors.append(str(x))
 p.on('pageerror',error)
 p.on('console',lambda m:error(m.text) if 'Hero fallback' in m.text else None)
 p.on('console',lambda m:error(m.text) if m.type=='error' and 'favicon' not in m.text else None)
 p.on('response',lambda r:error(r.url) if r.status>=400 and 'favicon' not in r.url else None)
 p.add_init_script('''let seed=5423;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='frame'?0:raf(f);''')
 p.goto(url,wait_until='domcontentloaded')
 p.wait_for_function('window.__realm?.title.heroReady',timeout=180000)
 def run(js):
    return p.evaluate('''()=>{const r=window.__realm,{title,player:P,story:S,world:W,areas:A,hud,clock,weather,rig,camera:C,dialog:D,post,scene,THREE}=r;
    const step=(n,inp={})=>{for(let i=0;i<n;i++)r.tick(1/30,inp)},place=(id,key)=>{let a=A.activate(id),e=a.entry(key);P.revive(e.pos,e.facing);rig.snap(P);return a};
    const log=()=>[A.id,S.phase,S.cinematic,P.state,P.grounded,P.feet.toArray(),D.active,S.state.choice1];'''+js+'}')
 import subprocess,tempfile
 run("""r.calm=true; S.preview=true;S.skipOpening=true;hud.begin(true,'new',1);
 S.finishPrologue('saved');S.timers=[];S.cinematic=false;S.fade=null;clock.hour=10.6;weather.kind='calm';weather.snap();
 place('home','start');P.facing=Math.PI;rig.snap(P);step(32);
 window.V=(x,y,z)=>new THREE.Vector3(x,y,z);
 window.at=P.feet.clone();
 window.resetPose=()=>{P.revive(at,Math.PI);P.invuln=0;rig.snap(P);step(5)};
 window.poll=n=>{for(let i=0;i<n;i++)P.update(1/60,r.input.poll(1/60),0)};
 return A.cur.ready.then(()=>true)""")
 p.add_style_tag(content='body>*:not(canvas):not(#stamina){display:none!important}')
 k=p.keyboard
 k.down('w');k.down('Shift')
 print(run("poll(47);return [...log(),P.speed,P.energy,P.sprinting]"))
 assert run("return P.sprinting&&P.speed>9")
 assert run("for(let i=0;i<32;i++){P.teleport(at);poll(10);if(P.exhausted)return true}return false")
 k.up('w');k.up('Shift')
 assert run("P.teleport(at);poll(125);return !P.exhausted&&P.energy===100")
 k.press('Shift')
 assert run("poll(1);return P.state==='dodge'")
 assert run("poll(60);return P.state==='move'&&P.grounded")
 print('Sprint, vila och rullning godkända')
 run('resetPose()')
 if stage==0 or stage>=4:
    k.press('x')
    assert run("poll(1);return P.swing?.kind==='heavy'")
    assert run("poll(85);r.input.press('attack');poll(63);r.input.press('attack',false);poll(1);return P.swing?.kind==='spin'")
    assert run("poll(68);return P.state==='move'")
    print('Tungt slag och virvelhugg godkända')
    run('resetPose()')
 tests=pathlib.Path(__file__).with_name('motion.js')
 if stage==0 or stage>=5:
    for frames,perfect in [(11,True),(14,False)]:
        run("resetPose();poll(1)")
        k.down('r')
        assert run(f"""poll({frames});const from=P.feet.clone().add(V(0,0,-1));
        const result=P.takeHit(1,from);return result==='blocked'&&P.parried==={str(perfect).lower()}&&P.energy{ '===' if perfect else '<' }100""")
        k.up('r')
        assert run("poll(2);P.update(1/60,{...r.input.empty,attack:true},0);return P.swing.dmg")== (3 if perfect else 1)
    run("resetPose();poll(1)")
    k.press('Shift')
    assert run("poll(7);return P.takeHit(1,at)==='ignored'&&P.counter>0")
    assert run("poll(75);return P.state==='move'&&P.grounded")
    print('Parering, block, motanfall och undanmanöver godkända')
    run('resetPose()')
 if tests.exists():run(tests.read_text()+f'\nprepare({stage});')
 if stage:
    for frame in range({1:41,2:40,3:35,4:55,5:36,6:42,7:50,8:46}[stage]):
        info=run(f"""const frame={frame},stage={stage};
        for(let i=0;i<5;i++){{
          const n=frame*5+i;
          if(stage===1)r.tick(1/60,{{moveY:n<130?1:0,diveHeld:n<115,dodge:n===0||n===128}});
          else window.action(n);
        }}
        let aim=P.feet.clone().add(V(0,.84,0)),off=V(3.12,.59,2.1);
        if(window.view)[aim,off]=view(aim,off);
        C.position.copy(aim).add(off);C.lookAt(aim);C.fov=38;C.updateProjectionMatrix();C.updateMatrixWorld(true);
        post.render(scene,C);return [...log(),P.energy,P.swing?.kind]""")
        if frame%6==0:print(frame,info)
        p.screenshot(path=str(out/('%03d.jpg'%frame)),quality=92)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','12','-i',str(out/'%03d.jpg'),'-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart',str(out)+'.mp4'],check=True)
 assert not errors,errors
 b.close()
