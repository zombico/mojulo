"""Browser controls, real CPU and a saved mixed rule set in the standalone arena."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,json
out=Path(sys.argv[1]).resolve()
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=sys.argv[2],args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    p=b.new_page(viewport={'width':1240,'height':818},accept_downloads=True)
    p.set_default_timeout(90000)
    errors=[]
    def record(e):
        errors.append(e.stack[:360])
        print(errors[-1])
    p.on('pageerror',record)
    p.on('console',lambda m:print(m.text[:155]) if m.type=='error' else None)
    p.goto((out/'Warriors-Road-II-Formats.html').as_uri())
    print(p.evaluate("()=>[window.__mojVersus?.phase,document.querySelector('#format-room .name')?.textContent]"))
    p.screenshot(path=str(out/'ring.png'))
    print('ring')
    tests=p.evaluate("""()=>{
        const all=[...document.querySelectorAll('#format-room nav button')]
        return all.map(b=>{
          b.click()
          const m=window.__mojVersus.match
          return [m.s.rules.finish||'ko',m.s.p[0].scheme,m.s.rules.systems||[],m.names]
        })
    }""")
    print(tests)
    assert [v[0] for v in tests]==['touch','ring','ko','ko','throw','ko']
    assert tests[3][1]=='limbs' and 'airjump' in tests[2][2]
    p.locator('select[name=finish]').select_option('ring')
    p.locator('select[name=motion]').select_option('air')
    p.locator('select[name=defense]').select_option('parry')
    p.locator('select[name=attacks]').select_option('limbs')
    p.locator('select[aria-label="Opponent"]').select_option('2')
    with p.expect_download() as dl:
        p.locator('#save-format').click()
    snapshot=json.load(open(dl.value.path()))
    print('mixed',snapshot)
    assert snapshot['fighters']==['serein','vesper']
    assert set(snapshot['rules']['systems'])==set(['limbs','strings','bound','airdash','airjump','airblock','parry'])
    p.locator('#format-room nav button').last.click()
    p.locator('#open-json').set_input_files(dict(name='invalid.json',mimeType='application/json',buffer=b'{}'))
    p.wait_for_function("document.querySelector('#format-room output').textContent.startsWith('Use a saved')")
    p.locator('#open-json').set_input_files(dl.value.path())
    p.wait_for_function("window.__mojVersus.match.s.rules.finish==='ring'&&window.__mojVersus.match.s.p[0].scheme==='limbs'")
    assert p.evaluate('window.__mojVersus.match.s.rules.systems')==snapshot['rules']['systems']
    p.locator('#watch-format').click()
    p.wait_for_function("window.__mojVersus.match.mode==='watch' && window.__mojVersus.match.s.f>110")
    p.locator('#play-format').click()
    p.locator('#format-room nav button').nth(3).click()
    p.locator('#play-format').click()
    p.keyboard.press('j')
    p.wait_for_function("window.__mojVersus.match.mode==='cpu' && window.__mojVersus.match.s.phase==='fight'")
    p.keyboard.down('k')
    p.wait_for_function("window.__mojVersus.match.lastMove!==null")
    p.keyboard.up('k')
    assert p.evaluate("window.__mojVersus.match.lastMove.slot")=='stand.2'
    print('Live four-limb rear hand received')
    p.locator('#play-format').click()
    p.set_viewport_size({'width':390,'height':844})
    assert p.evaluate('document.body.scrollWidth<=390')
    assert not errors,errors[:3]
    b.close()
