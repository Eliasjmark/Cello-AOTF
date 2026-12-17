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
 if stage==0:
    k.press('c')
    assert run("poll(2);return P.sneaking")
    k.press('c')
    assert run("poll(2);return !P.sneaking")
    k.down('w');k.down('Shift')
    assert run("P.teleport(V(10,W.home.H(10,103),103));poll(29);return P.sprinting")
    k.press('c')
    assert run("poll(11);return P.state==='slide'")
    assert run("poll(33);return !P.low&&P.feet.z<97&&P.state==='move'")
    k.up('Shift')
    assert run("poll(48);return P.state==='climb'")
    k.up('w')
    assert run("poll(55);return P.grounded&&P.state==='move'&&P.feet.y>1.5")
    print('Glidning och klättring godkända')
    assert run("""P.teleport(V(10,14,87));const hp=P.hp;poll(84);
        return P.grounded&&P.inHay&&P.hp===hp""")
    print('Hölandning godkänd')
    assert run("""resetPose();const moves=new Set();for(let i=0;i<80;i++){
        r.tick(1/60,{moveY:1,diveHeld:true,dodge:i===0,attack:i===32});
        if(P.swing)moves.add(P.swing.kind);
      }return moves.has('sprint')""")
    assert run("""resetPose();r.tick(1/60,{shield:true,attack:true});return P.swing?.kind==='bash'""")
    assert run("""resetPose();r.tick(1/60,{jump:true,jumpHeld:true});step(4,{jumpHeld:true});
        r.tick(1/60,{attack:true});return P.swing?.kind==='plunge'""")
    assert run("""resetPose();r.tick(1/60,{dodge:true});step(10);r.tick(1/60,{attack:true});return P.swing?.kind==='rising'""")
    assert run("""resetPose();P.energy=0;P.exhausted=true;
        r.tick(1/60,{attack:true});step(1,{strong:true});step(35);
        return P.state==='move'""")
    print('Sprintanfall, sköldstöt, hoppanfall, rullanfall och återgång godkända')
    assert run("""resetPose();const b=r.collider.boxes.find(x=>x.tag==='practice');
        const origin=b.min.z;P.teleport(V(1,W.home.H(1,98),98));step(6);
        step(18,{shield:true,moveY:1});const z=b.min.z;step(15,{shield:true,moveY:-1});
        return z<origin-.25&&b.min.z>z+.15""")
    print('Lådan gick att skjuta och dra')
    assert run("""resetPose();if(!r.songs.start())return false;
        step(7);r.tick(1/60,{up:true});const heard=r.songs.played.length===1;
        r.songs.stop();return heard&&!P.playing&&P.state==='move'""")
    assert run("""resetPose();const goat=r.goat;goat.give();
        goat.placeAt('home',P.feet,Math.PI);if(!goat.mount())return false;
        step(15,{moveY:1,diveHeld:true,dodge:true});
        const mounted=P.mount===goat&&!P.sprinting&&P.energy===100;
        goat.dismount();return mounted&&!P.mount""")
    assert run("""resetPose();P.hasHammer=true;
        P.update(1/60,{...r.input.empty,slam:true},0);const slam=P.state==='slam';
        poll(64);P.hasHammer=false;return slam&&P.state==='move'""")
    print('Flöjt, ridning och hammarens markslag godkända')
    assert run("""const sea=A.activate('sea');S.state.swim=true;
        const x=21045,z=47,y=P.waterAt(x,z);if(y==null)return false;
        P.revive(V(x,y-1.6,z),0);P.canSwim=true;poll(2);
        return P.swimming&&P.swim.mode==='surface'""")
    k.down('Shift');k.down('w');k.down('Control')
    assert run("poll(20);return P.swim.mode==='dive'&&P.energy<100&&P.state==='move'")
    k.up('Shift');k.up('w');k.up('Control')
    print('Ytsimning, dykning och snabbsimning godkända')
    run("place('home','start');resetPose()")
    assert run("""const button=Array.from({length:16},()=>({pressed:false}));
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[{connected:true,axes:[0,-1,0,0],buttons:button}]});
      const read=()=>r.input.poll(1/60);
      button[1].pressed=true;const first=read(),held=read();
      button[1].pressed=false;button[11].pressed=true;button[2].pressed=true;
      const heavy=read();delete navigator.getGamepads;
      return first.dodge&&!held.dodge&&held.diveHeld&&heavy.strong&&heavy.attackHeld&&!heavy.diveHeld""")
    print('Simulerad handkontroll godkänd')
    assert run("""resetPose();r.fx.hitstop=.05;
      r.tick(1/60,{strong:true});for(let i=0;i<6;i++)r.tick(1/60,{});
      return P.swing?.kind==='heavy'""")
    assert run("""resetPose();r.applySettings({difficulty:'Hard'});poll(1);
      for(let i=0;i<12;i++)P.update(1/60,{...r.input.empty,shield:true},0);
      const result=P.takeHit(1,P.feet.clone().add(V(0,0,-1)));r.applySettings({difficulty:'Normal'});
      return result==='blocked'&&!P.parried""")
    print('Buffring under träffstopp och kortare fönster på Hard godkända')
    assert run("""resetPose();const d=r.enemies,e=d.list.find(e=>e.kind==='shield');
       e.reset();e.setState('chase');e.facing=0;e.pos.copy(P.feet).add(V(0,0,-1.25));e.hp=12;
       const ctx={director:d,player:P,sfx:r.sfx,fx:r.fx};
       const block=e.hurt(1,P.feet,ctx);
       const hit=e.hurt(3,P.feet,{...ctx,kind:'heavy'});
       return block==='blocked'&&hit==='hit'&&!e.guard&&e.state==='stagger'""")
    print('Sköldgard bruten av tungt slag')
    assert run("""resetPose();const d=r.enemies;
      const a={pos:at.clone().add(V(1,0,0))},b={pos:at.clone().add(V(-1,0,0))},c={pos:at.clone().add(V(1,0,.5))};
      d.take(a);const wait=!d.canAttack(b,P);d.spacing=0;
      const opposite=d.canAttack(b,P)&&!d.canAttack(c,P);d.take(b);d.spacing=0;
      const max=!d.canAttack(c,P);d.release(a);d.release(b);return wait&&opposite&&max""")
    print('Angreppsvinklar och högst två angripare godkända')
    assert run("""place('pass','south');step(8);
      const pot=r.pots.list.find(p=>p.explosive),e=r.enemies.list.find(e=>e.area==='pass'&&e.kind==='askling'&&e.pos.distanceTo(pot.pos)<4);
      if(!e)return false;e.setState('chase');const hp=e.hp;r.pots.smash(pot);
      return pot.broken&&!pot.box.enabled&&e.hp<hp""")
    print('Sprängkrukan skadade närmaste askling')
    assert run("""const ty=W.dungeonAt('scrown').wingAt('scrown').typhon;
      for(const [b,key,st,limit] of [[r.bastion.boss,'cycle','stunned',6],[r.pyramid.boss,'hits','stunned',6],[ty,'heartHits','slumped',3]]){
        const hp=b.hp;b.state=st;b[key]=limit-1;b.onEvent=null;
        b.hurt(5,P.feet,{sfx:r.sfx});if(b.hp!==hp-1||b.state===st)return false;
      }return true""")
    print('Förstärkta slag kan inte hoppa över följande relikfas')
 if stage:
    for frame in range({1:41,2:40,3:35,4:55,5:36,6:42,7:50,8:46,9:42}[stage]):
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
