from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--single-process','--no-zygote','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 t=b.new_page(viewport={'width':840,'height':580})
 t.context.set_offline(True)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto(Path('HC17-Bellwater.html').resolve().as_uri())
 t.locator('#walk').click()
 t.keyboard.down('w')
 t.wait_for_function("document.getElementById('label').textContent.includes('E2')",timeout=35000)
 t.keyboard.up('w')
 t.locator('#save').click()
 point=t.evaluate("JSON.parse(localStorage.getItem('bellwater/district/1/save')).person")
 assert point['z']<25
 assert t.evaluate("document.querySelector('#view').getContext('webgl').getError()===0")
 assert not errors,errors
 print('Unmodified animation clock. Walked from E1 to E2, saved the new position, no WebGL errors.')
 b.close()
