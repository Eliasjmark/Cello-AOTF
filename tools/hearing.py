"""Starta ljudet genom en användargest och kontrollera att ett scenbyte tystar föregående röst."""
def hearing(p,run,shot):
    p.evaluate("""async()=>{const r=window.__realm;
      window.testSpeech=await import('./src/voices.js');await testSpeech.ready;
      document.addEventListener('keydown',()=>r.sfx.init(),{once:true})}""")
    p.keyboard.press('Shift')
    p.wait_for_function("__realm.sfx.ctx?.state==='running'")
    run("""r.calm=true;hud.begin(false,'new',1);step(2);return log()""")
    p.wait_for_function('testSpeech.playing()',timeout=15000)
    run("""S.film.skip();D.start([{who:'Maren',text:"My leg... I can't walk."}]);return true""")
    p.wait_for_function("testSpeech.mouth('maren')>.04")
    assert run("D.close();return !testSpeech.pending()")
    run("r.applySettings({voices:0});return true")
    assert run("return !testSpeech.available('Maren',\"My leg... I can't walk.\")")
    run("r.applySettings({voices:8});return true")
    print("Berättaren, Marens ljudnivå, avbrott och tyst reglage godkända")
