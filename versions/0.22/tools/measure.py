"""Mät den vanliga spelslingan i Chromium. Ange adress och antal bilder som argument."""
import sys,shutil,os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    args=['--enable-unsafe-swiftshader']
    if os.getenv('SOFTWARE'):args+=['--use-angle=swiftshader']
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=args)
    page=b.new_page(viewport={'width':960,'height':540})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
    page.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8080/')
    page.wait_for_function('window.__realm?.title.heroReady',timeout=120000)
    print(page.evaluate('''async()=>{
      const r=__realm;
      r.story.skipOpening=true;
      r.hud.begin(true,'new',1);
      r.applySettings({quality:2,scale:100,shadows:true,ao:true,adaptive:false});
      await r.areas.cur.ready;
      const gl=r.renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');
      return [r.areas.id,ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)];
    }'''),flush=True)
    count=int(os.getenv('FRAMES',sys.argv[2] if len(sys.argv)>2 and sys.argv[2].isdigit() else '120'))
    print(page.evaluate('''async count=>{
      const frame=()=>new Promise(requestAnimationFrame);
      for(let i=0;i<3;i++)await frame();
      let start=performance.now();
      for(let i=0;i<count;i++)await frame();
      return {images:count,fps:count*1000/(performance.now()-start),grounded:__realm.player.grounded};
    }''',count))
    b.close()
    assert not errors,errors
