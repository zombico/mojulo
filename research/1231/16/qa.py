"""Check both report layouts and the scored / unscored boundary offline."""
import os,sys,json
from pathlib import Path
from playwright.sync_api import sync_playwright
here=Path(__file__).resolve().parent
study=json.loads((here/'results.json').read_text())
page=Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('MOJULO_CHROMIUM','/tmp/chromium'))
    for width,height in [(1380,960),(390,844)]:
        ctx=browser.new_context(viewport=dict(width=width,height=height),offline=True)
        web=ctx.new_page()
        errors=[]
        web.on('pageerror',lambda e:errors.append(str(e)))
        web.on('request',lambda r:errors.append(r.url[:100]) if r.url.startswith('http') else None)
        web.goto(page.as_uri())
        assert web.locator('nav button').count()==10
        assert web.locator('#audit figure').count()==2
        for figure in web.locator('#audit figure').all():
            before=figure.locator('img').get_attribute('src')
            figure.locator('button').last.click()
            assert before!=figure.locator('img').get_attribute('src')
            figure.locator('button').first.click()
        for n,v in study['visits'].items():
            web.locator('nav button').nth(int(n)-1).click()
            assert web.locator('.call').count()==len(v['calls'])
            assert web.locator('#stage img').count()==len(v['frames'])
            web.evaluate('Promise.all([...document.images].map(i=>i.decode()))')
            web.locator('summary').click()
            assert web.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,n)
            web.locator('summary').click()
        web.locator('nav button').nth(3).click()
        slide=web.locator('input[type=range]')
        for k,value in [('End','100%'),('Home','0%')]:
            slide.press(k)
            assert web.locator('#cut').evaluate('(e)=>e.style.left')==value
        web.reload()
        web.evaluate('Promise.all([...document.images].map(i=>i.decode()))')
        web.screenshot(path=str(page.parent/(str(width)+'-qa.png')),full_page=True)
        assert not errors,errors
        print(width,'OK')
        ctx.close()
    browser.close()
