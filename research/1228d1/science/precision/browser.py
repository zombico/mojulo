"""Offline UI, raster and comparison replay checks with Playwright and Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,subprocess,json

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=sys.argv[2])
    page=browser.new_page(viewport={'width':1350,'height':980},reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)[:200]))
    page.context.set_offline(True)
    page.goto(Path(sys.argv[1]).resolve().as_uri())
    page.wait_for_selector('#rows button',timeout=5000)
    assert page.locator('#policies b').all_text_contents()==['248','248','224','256','256']
    assert '1,484' in page.inner_text('#proof') and '1,536' in page.inner_text('#proof')
    page.locator('#policies button').first.click()
    assert 'Outside tolerance' in page.inner_text('#verdict')
    page.click('#reset')
    assert 'Within tolerance' in page.inner_text('#verdict')
    page.click('#pause')
    page.wait_for_timeout(180)
    page.click('#pause')
    for b in page.locator('#rows button').all():
        b.click()
        page.locator('#bars button').nth(18).click()
        assert page.inner_text('#pixels')!='—'
    page.select_option('#factor','0.25')
    assert 'Withhold' in page.inner_text('#invoice')
    page.eval_on_selector('#budget','el=>{el.value=2;el.dispatchEvent(new Event("input"))}')
    assert page.inner_text('#blockLabel')=='2'
    page.select_option('#frames','128')
    with page.expect_download() as download:
        page.click('#save')
    saved=download.value.path()
    replay=['node',str(Path(__file__).with_name('replay.mjs'))]
    receipt=json.loads(saved.read_text())
    assert json.loads(subprocess.check_output(replay+[str(saved)]))==receipt
    receipt['scored']['local']['hits']+=1
    assert subprocess.run(replay,input=json.dumps(receipt),text=True,capture_output=True).returncode!=0
    page.click('#reset')
    if len(sys.argv)>3:
        page.screenshot(path=sys.argv[3],full_page=True,type='jpeg',quality=94)
    page.set_viewport_size({'width':390,'height':850})
    for b in page.locator('#rows button').all():
        b.click()
        assert page.evaluate('document.body.scrollWidth<=innerWidth')
    assert not errors,errors
    browser.close()
    print('Offline raster, controls, saved comparison, tamper rejection and mobile checks passed.')
