"""Driv de riktiga valen, föremålens överlämning och epilogerna med den vanliga spelslingan."""
def scenes(p,run,shot):
    def esc():
        p.keyboard.press('Escape')
        run('step(2)')
    run("r.calm=true;hud.begin(true,'new',1);step(2)")
    p.keyboard.press('Enter')
    assert run("return S.film.sequence.index===1")
    esc()
    assert run("step(35);return !S.opening&&!S.cinematic&&P.grounded&&!r.pause.open")
    for choice in [1,0]:
        run("S.newGame();S.film.skip();place('village','south');P.teleport(new THREE.Vector3(0,.1,32));step(15)")
        esc()
        run("P.teleport(W.prologue.refugee.clone().add(new THREE.Vector3(0,0,1.35)));step(15);step(1,{interact:true});step(4)")
        esc()
        assert run("return S.film.isChoice")
        esc()
        assert run("return S.film.isChoice&&S.phase==='prologue'&&!r.pause.open")
        if choice==1:shot('choice1')
        run(f"step(1,{{pick:{choice+1}}});step(5)")
        esc()
        assert run("return S.phase")==['carry','titan'][choice]
    run("P.teleport(A.cur.entry('aetheria').pos);step(220)")
    esc()
    assert run("return S.phase==='free'&&S.state.choice1==='saved'&&!S.cinematic")
    run('S.talkLyra();step(4);D.advance();D.advance();D.advance();D.advance();step(8)')
    shot('lyra')
    esc()
    run("step(60);S.timers=[];S.fade=null;S.cinematic=false;rig.cinematic=null;S.preview=true;place('village','aetheria');hud.fade(false)")
    for kind in ['hammer','prism','scales','sandals','trident','mask']:
        run(f"S.itemGet('{kind}');step(50)")
        assert run("return S.film.sequence?.name")==kind
        if kind=='hammer':shot('hammer')
        esc()
        assert run("return D.active&&!!S.shown")
        run("while(D.active)D.advance();step(3)")
        assert run("return !S.cinematic&&!S.shown")
        print('Relik',kind)
    for name in ['chronicle.spireBossDefeated','seaStory.templeBossDefeated','frostStory.mawBossDefeated','othrysStory.kronosDefeated']:
        num=['chronicle','seaStory','frostStory','othrysStory'].index(name.split('.')[0])+2
        for k in [1,0]:
            if num==5:
                run("S.cinematic=false;place('othrone','entrance');let w=W.crown.wingAt('othrone');w.state.cleared.kronos=true;w.kronos.state='gone';w.kronos.model.root.visible=false;P.teleport(w.V(0,0,6));P.facing=Math.PI;return A.cur.ready.then(()=>true)")
            run(f"r.{name}();step(150)")
            esc()
            esc()
            assert run('return S.film.isChoice'),name
            if num==5 and k:
                run('step(30)')
                shot('choice5')
            run(f'step(1,{{pick:{k+1}}});step(5)')
            if num==5:
                run('step(48)')
                shot('taken' if k else 'shattered')
            esc()
            result=run(f"return S.state.choice{num}")
            print('Val',num,k,result)
            assert result=={2:['spared','slain'],3:['freed','pearl'],4:['trusted','refused'],5:['shattered','taken']}[num][k]
            if num==5:
                assert run('return S.film.sequence?.name') in ['dawn','ashes','crowned']
                esc()
                assert run('return r.othrysStory.credits.active')
                run('r.othrysStory.credits.finish();step(175)')
                assert run("return A.id==='house'&&!S.cinematic&&P.grounded&&P.state==='move'")
    for name,karma in [('dawn',3),('ashes',-2),('crowned',0)]:
        run(f"S.state.karma={karma};S.state.choice5='{('taken' if name=='crowned' else 'shattered')}';r.othrysStory.startEnding();step(35);return S.film.other?.ready?.then(()=>true)")
        assert run('return S.film.sequence.name')==name
        shot(name)
        run('for(let j=0;j<40&&S.film.sequence;j++){S.film.next();step(4)}')
        assert run('return r.othrysStory.credits.active')
        run('r.othrysStory.credits.finish();step(175)')
        assert run("return A.id==='house'&&!S.cinematic&&P.grounded")
    print('Slut och val godkända')

    for area,kind in [('sea','sea'),('frost','frost')]:
        run(f"place('{area}','rest');S.cinematic=true;D.start([{{who:'Kronos',text:'',vision:'{kind}'}}]);step(53);return A.cur.ready.then(()=>true)")
        shot('vision-'+kind)
        esc()
    run("S.cinematic=false;place('willowmere','west');P.teleport(r.chronicle.raidHome.clone().add(new THREE.Vector3(0,.1,9)));P.invuln=200;r.chronicle.startRaid();step(46);return A.cur.ready.then(()=>true)")
    shot('willowmere')
    run('step(39)')
    esc()
    assert run("return r.chronicle.raid.phase==='fight'")
    run('r.chronicle.raid.t=25.95;step(43)')
    shot('seren')
    assert run("return S.film.conversation.hit")
    esc()
    run('step(95)')
    esc()
    assert run("return S.state.titanRaid&&!S.cinematic")
    print('Willowmere godkänd')
