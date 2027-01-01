"""Run an emitted World directly in Chromium. Exercise both choices in every opening."""
from pathlib import Path
import sys,json
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=sys.argv[2],args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=b.new_page(viewport={'width':1024,'height':704})
    page.set_default_timeout(90000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(e.stack[:360]))
    page.goto((root/'road.html').as_uri())
    page.wait_for_function('window.__mojVersus?.match?.t > 0')
    print('load',errors)
    page.screenshot(path=str(root/'corner.png'))
    results=page.evaluate("""()=>{
        const desk=document.querySelector('#exchange-desk'),sel=desk.querySelector('select'),seek=desk.querySelector('input')
        const out=[]
        for(let i=0;i<sel.options.length;i++){
          sel.selectedIndex=i;sel.dispatchEvent(new Event('change'))
          for(const b of desk.querySelectorAll('nav button')){
            b.click()
            seek.value=seek.max;seek.dispatchEvent(new Event('input'))
            const v=window.__mojVersus
            out.push([i,desk.querySelector('p').textContent,v.bodies.every(b=>!!b.played),v.match.t])
          }
        }
        sel.selectedIndex=2;sel.dispatchEvent(new Event('change'))
        return out
    }""")
    expected=json.loads((root/'evidence.json').read_text())
    assert len(results)==2*len(expected)
    for ix,(idx,caption,played,tick) in enumerate(results):
        assert idx==ix//2 and 'Replay verified' in caption and played and tick==expected[idx]['lines'][ix%2]['frames'],(ix,caption,played,tick,errors)
    print(len(results),'lines verified',errors)
    page.wait_for_timeout(500)
    page.screenshot(path=str(root/'kick.png'))
    page.evaluate("""()=>{
        document.querySelector('#regions').click()
        document.querySelector('#speed').click()
        document.querySelector('#again').click()
    }""")
    page.wait_for_function("document.querySelector('#exchange-desk p').textContent.includes('Replay verified')")
    page.evaluate("document.querySelector('#live').click()")
    page.keyboard.press('j')
    page.wait_for_function("window.__mojVersus.match.mode==='cpu'&&window.__mojVersus.match.s.phase==='fight'")
    page.keyboard.down('k')
    page.wait_for_function("window.__mojVersus.match.lastMove!==null")
    page.keyboard.up('k')
    print('live',page.evaluate('window.__mojVersus.match.lastMove.id'))
    page.evaluate("document.querySelector('#live').click()")
    assert page.evaluate("window.__mojVersus.match.mode==='versus' && !document.querySelector('#exchange-desk footer').hidden")
    assert not errors,errors[:3]
    print('returned to the exchange')
    b.close()
