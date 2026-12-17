"""Läs in varje arena med länken till scenen och visa även fallet i samma arena."""
def bosses(p,run,shot,url):
    for key in ['hrungnir','apophis','ammit','typhon','ketos','thrym','kronos']:
        print('Arena',key)
        p.goto(url+'?scene='+key,wait_until='domcontentloaded')
        p.wait_for_function('window.__realm?.title.heroReady',timeout=180000)
        name=run("r.calm=true;step(77);return A.cur.ready.then(()=>S.film.sequence?.name)")
        assert name==key.capitalize()+'-rise',name
        shot(key)
        run("step(48);if(D.active)S.film.skip();const a=S.film.boss.actor;a.state='dead';a.st=0;a.onEvent('dying',a);step(19)")
        assert run("return S.film.sequence?.name")==key.capitalize()+'-fall'
        shot(key+'-fall')
        assert run("step(42);return !S.film.sequence")
        assert run("return !localStorage.getItem('cello-ashes-of-the-fallen:save:1')")
