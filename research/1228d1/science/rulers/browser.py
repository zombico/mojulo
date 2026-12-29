"""Run offline pixel and export checks. Optional third argument saves an overview JPEG."""
from playwright.sync_api import sync_playwright
import sys,json,subprocess
from pathlib import Path

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=sys.argv[2])
    page=browser.new_page(viewport={'width':1330,'height':930},reduced_motion='reduce')
    page.context.set_offline(True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(e))
    page.goto(Path(sys.argv[1]).resolve().as_uri())
    page.wait_for_selector('nav button')
    checks=0
    for study in page.locator('nav button').all():
        study.click()
        for setting in page.locator('#settings button').all():
            setting.click()
            score=page.inner_text('#score')
            for density in ['Fine scale','Coarse scale']:
                assert page.inner_text('#density')==density
                assert 'verified' in page.inner_text('#status')
                normal=page.inner_text('#imageValue')
                page.click('#drift')
                assert 'mismatch' in page.inner_text('#status')
                assert score==page.inner_text('#score')
                shifted=page.inner_text('#imageValue')
                if study.get_attribute('data-id') in ['shadow','flight','hydro']:
                    print(density,setting.inner_text(),score,normal,shifted,flush=True)
                page.click('#drift')
                assert page.inner_text('#imageValue')==normal
                page.click('#density')
                checks+=2
    page.click('[data-id="star"]')
    page.locator('#settings button').last.click()
    assert page.inner_text('#score')=='Unresolved'
    page.click('[data-id="shadow"]')
    page.eval_on_selector('#b',"(e)=>{e.value=218;e.dispatchEvent(new Event('input'))}")
    assert page.inner_text('#score')=='Unresolved'
    page.click('#reset')
    assert page.inner_text('#score').startswith('7.35')
    with page.expect_download() as d:
        page.click('#save')
    pair=json.loads(d.value.path().read_text())
    verified=subprocess.check_output(['node',str(Path(__file__).with_name('rulers.mjs')),'replay'],
        text=True,input=json.dumps(pair))
    assert json.loads(verified)==pair
    page.set_viewport_size({'width':390,'height':850})
    for study in page.locator('nav button').all():
        study.click()
        assert page.evaluate('document.body.scrollWidth<=innerWidth')
    print(checks,'calibration checks, missing signals, replay and mobile widths passed')
    if len(sys.argv)>3:
        page.set_viewport_size({'width':1700,'height':1640})
        page.add_style_tag(content='#stage{width:800px;height:298px;min-height:298px} #transport{display:none}')
        page.wait_for_timeout(150)
        page.evaluate("""()=>{
          const card=document.createElement('canvas')
          card.width=1700;card.height=1640
          card.style='position:fixed;inset:0;z-index:5'
          const g=card.getContext('2d')
          g.fillStyle='#081317';g.fillRect(0,0,1700,1640)
          g.fillStyle='#8df4d6';g.font='bold 20px monospace'
          g.fillText('MOJULO    /    SCIENCE STUDIO    /    1228d1',42,42)
          g.fillStyle='#f8f1e6';g.font='56px Georgia,serif';g.fillText('A ruler that travels',40,105)
          const list=document.querySelectorAll('nav button')
          for(const [j,node] of [...list].entries()){
            node.click()
            if([4,5].includes(j)){const slide=document.getElementById("cursor");slide.value=slide.max;slide.dispatchEvent(new Event("input"))}
            const x=42+820*(j%2), y=146+370*Math.floor(j/2)
            g.drawImage(document.getElementById('picture'),x,y,800,298)
            g.textAlign='left';g.font='600 24px system-ui';g.fillStyle='#e9f0eb'
            g.fillText(node.textContent,x,y+333)
            g.font='20px monospace';g.fillStyle='#9eb4ba'
            g.fillText(document.getElementById('quantity').textContent,x+224,y+333)
            g.textAlign='right';g.font='22px monospace';g.fillStyle='#86f0d0'
            g.fillText(document.getElementById('score').textContent,x+799,y+333)
          }
          document.body.append(card)
        }""")
        page.screenshot(path=sys.argv[3],type='jpeg',quality=94)
    assert not errors,errors
    browser.close()
