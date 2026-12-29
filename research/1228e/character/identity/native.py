"""Offline continuation from an explicitly supplied, trusted Harbour build."""
import tempfile,os,json,sys,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
base,project=map(Path,sys.argv[1:3])
def pack(source,active,out):
 subprocess.run(['node',str(Path(__file__).with_suffix('.mjs')),base,source,active,out],check=True)
def run(src,out,skill,exit):
 ctx=b.new_context(offline=True)
 page=ctx.new_page()
 page.on('pageerror',lambda e:print(str(e)[:200]))
 page.set_default_timeout(7000)
 page.goto(src.as_uri())
 page.locator('[data-cmd=learn-'+skill+']').click()
 page.locator('[data-cmd=learn-'+skill+']').wait_for(state="detached")
 cp=page.evaluate('harbourReading().checkpoint')
 assert skill in cp['learned']
 with page.expect_download() as event:page.locator('#copy').click()
 event.value.save_as(out)
 ctx.close()
 ctx=b.new_context(offline=True)
 page=ctx.new_page()
 page.goto(out.as_uri())
 page.locator('[data-cmd=walk-'+exit+']:enabled').wait_for(timeout=6000)
 assert page.evaluate('harbourReading().checkpoint')==cp
 ctx.close()
 return cp
with tempfile.TemporaryDirectory() as td,sync_playwright() as pw:
 d=Path(td)
 b=pw.chromium.launch(**({'executable_path':os.environ['CHROMIUM']} if 'CHROMIUM' in os.environ else {}))
 pack(project,'west',d/'a.html')
 west=run(d/'a.html',d/'b.html','signals','tower')
 pack(d/'b.html','pass',d/'c.html')
 high=run(d/'c.html',d/'d.html','trail','fort')
 pack(d/'d.html','extract',d/'file.json')
 before=json.loads(project.read_text())
 after=json.loads((d/'file.json').read_text())
 assert before['characters']==after['characters'] and before['bindings']==after['bindings']
 for w,checkpoint in zip(before['worlds'],[west,high]):
  assert checkpoint['tick']>w['checkpoint']['tick']
  w['checkpoint']=checkpoint
 assert before==after
 print('Two offline saves and two fresh contexts passed',[(w['ref'],w['checkpoint']['tick'],w['checkpoint']['learned']) for w in after['worlds']])
 b.close()
