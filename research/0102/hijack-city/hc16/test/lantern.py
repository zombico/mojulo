from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--disable-dev-shm-usage'])
 t=b.new_page(viewport={'width':1260,'height':803})
 t.context.set_offline(True)
 errors=[]
 t.on('pageerror',lambda e: (errors.append(str(e)),print(e,flush=True)))
 t.goto(Path('Lantern-Post.html').resolve().as_uri())
 t.wait_for_timeout(430);t.screenshot(path='night.png')
 def click(id):t.locator('#'+id).click()
 def action():
  if 'Walk there' in t.locator('#go').text_content():t.keyboard.press('e')
  t.wait_for_function("!document.querySelector('#go').textContent.includes('Stop')",timeout=7000)
  t.keyboard.press('e')
 def data():return t.evaluate("JSON.parse(localStorage.getItem('lantern-post/island/1'))")
 action()
 click('press');action()
 first=data()
 assert first['jobs']=={'post':{'delivered':1},'press':{'angles':[8],'filed':False}},first
 t.reload();assert data()==first
 t.screenshot(path='press.png')
 click('post');action();assert data()['jobs']['press']==first['jobs']['press']
 click('press');action();action()
 assert data()['jobs']['post']=={'delivered':2}
 click('post');action()
 assert t.locator('#money').inner_text().startswith('75')
 end=data();t.keyboard.press('e');click('go');assert data()==end
 t.reload();assert t.locator('#headline').inner_text()=='Last boat home'
 print('Offline. Alternated 2 roles, revisited lighthouse, reloaded after a photo and after winning. Paid 30 + 45 once.',flush=True)
 assert not errors
 b.close()
