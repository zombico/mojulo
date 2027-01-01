"""Offline smoke test of submitted and unassisted dashboards. Pass a replay directory."""
import json,os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright

def inspect(browser,file,width):
    page=browser.new_page(offline=True,viewport={'width':width,'height':900},reduced_motion='reduce')
    page.set_default_timeout(2000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('request',lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    page.goto(file.as_uri())
    page.evaluate('document.fonts.ready')
    body=page.locator('body')
    text=body.inner_text()
    overflow=page.evaluate('document.documentElement.scrollWidth')-width
    slider=page.locator('input[type=range]').first
    shot=file.with_suffix(f'.{width}.png')
    page.screenshot(path=shot,full_page=True)
    file.with_suffix(f'.{width}.txt').write_text(text)
    changed=False
    if slider.count() and not slider.is_visible():
        page.get_by_text('Quote lab',exact=True).first.click()
    if slider.count() and slider.is_visible():
        text=body.inner_text()
        file.with_suffix(f'.{width}.quotes.txt').write_text(text)
        slider.evaluate('(el)=>{el.value=0;el.dispatchEvent(new Event("input",{bubbles:true}))}')
        first=body.inner_text()
        slider.evaluate('(el)=>{el.value=el.max;el.dispatchEvent(new Event("input",{bubbles:true}))}')
        changed=first!=body.inner_text() and first!=text
    result=dict(page=file.stem,width=width,overflow=overflow,errors=errors,mixResponds=changed)
    page.close()
    return result

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for file in sorted(Path(sys.argv[1]).resolve().glob((sys.argv[2] if len(sys.argv)>2 else '*')+'-normal.html')):
            for width in (1360,390):
                print(json.dumps(inspect(browser,file,width)),flush=True)
        browser.close()
