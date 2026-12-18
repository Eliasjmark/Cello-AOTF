"""Kör mot en lokal webbserver med Python, Playwright och Chromium."""
import os,sys,pathlib,shutil,json
from playwright.sync_api import sync_playwright
url=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8080/'
out=pathlib.Path(sys.argv[2] if len(sys.argv)>2 else 'bilder')
out.mkdir(exist_ok=True,parents=True)
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which("chromium"),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport=dict(width=960,height=540))
 def error(x):
    print(x,flush=True)
    errors.append(str(x))
 p.on('pageerror',error)
 p.on('console',lambda m:error(m.text) if 'Hero fallback' in m.text else None)
 p.on('console',lambda m:error(m.text) if m.type=='error' and 'favicon' not in m.text and '404' not in m.text else None)
 p.on('response',lambda r:error(r.url) if r.status>=400 and 'favicon' not in r.url else None)
 p.add_init_script('''let seed=5423;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='frame'?0:raf(f);''')
 p.goto(url,wait_until='domcontentloaded')
 p.wait_for_function('window.__realm?.title.heroReady',timeout=180000)
 def run(js):
    return p.evaluate('''()=>{const r=window.__realm,{title,player:P,story:S,world:W,areas:A,hud,clock,weather,rig,camera:C,dialog:D,post,scene,THREE}=r;
    const step=(n,inp={})=>{for(let i=0;i<n;i++)r.tick(1/30,inp)},place=(id,key)=>{let a=A.activate(id),e=a.entry(key);P.revive(e.pos,e.facing);rig.snap(P);return a};
    const log=()=>[A.id,S.phase,S.cinematic,P.state,P.grounded,P.feet.toArray(),D.active,S.state.choice1];'''+js+'}')
 def shot(name,js='post.render(scene,C)'):
    print(name,run(js+';return log()'),flush=True)
    p.screenshot(path=str(out/(name+'.jpg')),quality=95,timeout=180000)
 p.evaluate('document.fonts.ready.then(()=>true)')
 if '--routes' in sys.argv:
    from routes import routes
    routes(run)
    b.close()
    assert not errors,errors
    sys.exit(0)
 if '--trials' in sys.argv:
    from trials import trials
    trials(run,shot)
    b.close()
    assert not errors,errors
    sys.exit(0)
 if '--sites' in sys.argv:
    from discover import sites
    sites(p,run,shot)
    b.close()
    assert not errors,errors
    sys.exit(0)
 if '--voices' in sys.argv:
    from hearing import hearing
    hearing(p,run,shot)
    b.close()
    assert not errors,errors
    sys.exit(0)
 if '--rig' in sys.argv or os.getenv('RIG'):
    from rig import rig_test
    rig_test(run)
    b.close()
    assert not errors,errors
    sys.exit(0)
 if '--portraits' in sys.argv or os.getenv('PORTRAITS'):
    from portraits import portraits
    portraits(p,run,shot)
    b.close()
    assert not errors,errors
    sys.exit(0)
 if '--walk' in sys.argv or os.getenv('WALK'):
    from paths import walk
    walk(run)
    b.close()
    assert not errors,errors
    sys.exit(0)
 if '--bosses' in sys.argv or os.getenv('BOSSES'):
    from bosses import bosses
    bosses(p,run,shot,url)
    b.close()
    assert not errors,errors
    sys.exit(0)
 if '--scenes' in sys.argv or os.getenv('SCENES'):
    from scenes import scenes
    scenes(p,run,shot)
    b.close()
    assert not errors,errors
    sys.exit(0)
 shot('00-title','title.t=4;title.update(0);title.render()')
 print(run("r.calm=true;hud.begin(false,'new',1);step(2);return log()"))
 shot('intro')
 if run('return !!S.film'):
    for i,name in [(1,'islands'),(4,'relics'),(7,'titan'),(11,'bed'),(13,'blast'),(14,'window')]:
        run(f'while(S.film.sequence.index<{i})S.film.advance();step(23);return S.film.other?.ready?.then(()=>true)')
        shot(name)
 print(run("step(2360);return log()"))
 shot('house')
 print(run("S.travel('home','door',{door:true});step(90);return log()"))
 print(run("S.travel('village','south');step(80);P.teleport(new THREE.Vector3(0,0.2,32));step(65);return log()"))
 shot('gate')
 if run('return !!S.film'):
    for name in ['approach','rescue']:
        run('S.film.advance();step(49)')
        shot(name)
 print(run('step(500);P.teleport(W.prologue.refugee.clone().add(new THREE.Vector3(0,0,1.35)));step(15);S.talkMarenPrologue();step(34);return log()'))
 shot('maren')
 print(run('for(let i=0;i<20&&D.active;i++){if(D.steps[D.i]?.choices)D.choose(0);else D.advance()}step(20);return log()'))
 shot('carry')
 if run("return !!S.film"):
    run("P.teleport(A.cur.entry('aetheria').pos);step(15)")
    shot('arrival')
 print(run("P.teleport(A.cur.entry('aetheria').pos);step(240);return log()"))
 shot('camp')
 print(run("for(let i=0;i<20&&D.active;i++)D.advance();step(90);return log()"))
 assert run("return S.state.choice1==='saved' && S.phase==='free'")
 (out/'save.json').write_text(json.dumps(run("return {...localStorage}")))
 p.add_style_tag(content='body>*:not(canvas){display:none!important}.hud{display:none!important}')
 views=[
 ('home',11,'calm',[-1,2.1,94],[-6,1.8,105],'start'),
 ('village',0,'calm',[6,5.6,24],[-6,3,6],'south'),
 ('field',18.4,'calm',[3000,9,65],[2950,5,-12],'rest'),
 ('desert',12,'calm',[8070,9,27],[8180,12,0],'rest'),
 ('sea',12,'calm',[21078,-5,89],[21070,-9,80],'north'),
 ('frost',11,'blizzard',[26013,5,139],[26006,3,115],'south'),
 ('othrys',14,'storm',[31867,9,17],[31950,14,4],'west')]
 for k,(id,h,w,pos,look,key) in enumerate(views,1):
    run(f"return A.activate('{id}').ready?.then(()=>true)")
    js=f"""let a=place('{id}','{key}');clock.hour={h};weather.kind='{w}';weather.snap();S.state.swim=true;
    if(a.id==='village'){{S.phase='prologue';S.titan.reset();W.villageFires.forEach(f=>f.level=1)}}else S.phase='free';
    rig.cinematic={{pos:new THREE.Vector3(...{pos}),look:new THREE.Vector3(...{look}),speed:100,cut:true}};step(26);
    C.position.set(...{pos});C.lookAt(...{look});C.fov=55;C.updateProjectionMatrix();post.render(scene,C);rig.cinematic=null"""
    shot(f'{k:02}-'+id,js)
    assert run('return P.grounded'),id
 if run("return !!r.settings"):
    old=json.loads((pathlib.Path(__file__).parent/'save-0213.json').read_text())
    p.evaluate('s=>Object.assign(localStorage,s)',old)
    print('Sparfil',run("S.loadGame(JSON.parse(localStorage.getItem('cello-ashes-of-the-fallen:save:1')));step(40);return log()"))
    assert run("return S.state.choice1==='saved' && P.grounded && A.id==='village'")
    report=run('''let report={}; W.paths.north.raise(true);
      for(let [id,a] of Object.entries(A.list)){
        let oct=a.ensureOctree(), all=Object.values(a.entries);
        let sample=(pos,dx,dz)=>oct.rayIntersect(new THREE.Ray(pos.clone().add(new THREE.Vector3(dx,1.4,dz)),new THREE.Vector3(0,-1,0)));
        let hits=0,steps=0;
        for(const e of all) for(let [x,z] of [[0,0],[.45,0],[-.45,0],[0,.45],[0,-.45]]){
          const h=sample(e.pos,x,z);steps++;
          if((h&&h.distance<3)||(id==='village'&&S.groundAt(e.pos.x+x,e.pos.y,e.pos.z+z)!=null))hits++;
        }
        report[id]=[hits,steps]; if(a!==A.cur)a.octree=null;
      }W.paths.north.lower();return report''')
    print('Områden',report)
    assert all(a==b for a,b in report.values()),report
    print('Grafik',run('''r.pause.showOptions();
      const names=r.pause.items.map(x=>x.el.textContent);
      r.pause.items[5].adjust(1);r.pause.items[5].adjust(1);
      r.applySettings({pixel:true});step(4);post.render(scene,C,{pixel:true});
      const height=r.renderer.domElement.height;
      r.applySettings({pixel:false,shadows:true,ao:true,quality:2,scale:100});step(4);
      return [height,names]'''))
    assert run("return !r.settings.pixel")
 if run('return !!S.film'):
    run('r.sfx.init()')
    p.wait_for_function('window.__realm.sfx.buf?.thud',timeout=30000)
    assert run('''const {sfx}=r;
      for(let [id,indoor,water] of [['cave',true,false],['house',true,false],['sea',false,true],['home',false,false]]){
        sfx.space.update(C,{id,indoor},water);
        sfx.sample('thud',{at:P.feet,vol:.1});
      }
      return sfx.space.rooms.size===4''')
    print('Fyra akustikprofiler')
 b.close()
 assert not errors,errors
