"""Optional continuity check on an isolated Westward Harbour test build."""
from pathlib import Path
import json,os,sys,tempfile
from playwright.sync_api import sync_playwright
page=Path(sys.argv[1]).resolve()
def contents(path):
    return json.loads(path.read_text().split('id="payload">')[1].split('</script>')[0])
with sync_playwright() as p, tempfile.TemporaryDirectory() as td:
    b=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM']} if 'CHROMIUM' in os.environ else {}))
    def open_page(path):
        ctx=b.new_context(offline=True,accept_downloads=True)
        tab=ctx.new_page()
        tab.goto(path.as_uri())
        tab.wait_for_function('()=>typeof harbourReading==="function"')
        return ctx,tab
    context,tab=open_page(page)
    before=contents(page)
    tab.locator('[data-cmd="learn-signals"]').click()
    tab.wait_for_function('()=>harbourReading().checkpoint.learned.includes("signals")')
    state=tab.evaluate('harbourReading().checkpoint')
    assert state['tick']>before['checkpoint']['tick']
    restored=Path(td)/'new.html'
    with tab.expect_download() as event:
        tab.locator('#copy').click()
    event.value.save_as(restored)
    context.close()
    after=contents(restored)
    assert after['bundle']['characterStudy']==before['bundle']['characterStudy']
    assert after['checkpoint']==state
    context,tab=open_page(restored)
    assert tab.evaluate('harbourReading().checkpoint')==state
    print('Offline save and reopen passed. Tick',state['tick'],'learned',state['learned'])
    context.close()
    b.close()
