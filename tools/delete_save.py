"""Kör i en isolerad profil med två kopior av den äldre testfilen."""
import json, shutil, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

key = 'cello-ashes-of-the-fallen:save:'
data = json.loads(Path(__file__).with_name('save-0213.json').read_text())
raw = data[key+'1']
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':960,'height':540})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8080/',wait_until='domcontentloaded')
    page.wait_for_function('window.__realm?.title.heroReady',timeout=150000)
    page.evaluate("""([k,v])=>{localStorage[k+'1']=v;localStorage[k+'2']=v;__realm.title.showMain()}""",[key,raw])
    def saved(n):
        return page.evaluate('k=>localStorage.getItem(k)',key+str(n))
    def click(name):
        page.get_by_text(name,exact=True).filter(visible=True).first.click(timeout=10000)
    click('Delete Save')
    click('File 1')
    assert page.locator('#title-confirm .on').inner_text().lower()=='cancel'
    click('Cancel')
    assert saved(1)==saved(2)==raw
    click('File 1')
    click('Delete')
    assert saved(1) is None and saved(2)==raw
    assert page.evaluate("__realm.title.fileMode==='new' && __realm.title.cur===0")
    click('Back')
    click('Delete Save')
    assert page.locator('#title-files .file').first.get_attribute('aria-disabled')=='true'
    click('File 2')
    click('Delete')
    assert saved(1) is None and saved(2) is None
    click('Back')
    assert page.locator('#title-menu').get_by_text('Continue',exact=True).count()==0
    click('New Game')
    click('File 2')
    page.wait_for_function("__realm.hud.started && __realm.story.slot===2 && __realm.story.phase==='intro'",timeout=15000)
    assert not errors,errors
    print('Godkänt. Avbryt, separat radering, tom plats och ny värld i fil 2.')
    browser.close()
