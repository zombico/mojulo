import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright
def load(f):return json.loads(Path(f+'.json').read_text())
ref=load('src/shared')
out={}
for f in Path('replay').glob('*-support.json'):
 k=f.name.split('-support')[0];d=load('replay/'+k);s=json.loads(f.read_text())
 assert not d['gl'] and not d['fail'] and not s['missing'] and not s['blockedAt']
 assert len(s['route'])==1401 and all(x[3]==0 for x in s['route'])
 assert d['route']==ref['route'] and d['anchors']==ref['anchors']
 assert len(d['checks'])==9 and all(t['margin']>.53 and t['wall'] for t in d['checks'])
 assert all(d['result'][a]==ref['result'][a] for a in ['archCrossing','archStop','boulderStop','roofStop'])
 assert all(d['result'][a]['maxError']<1e-5 for a in ['upstream','downstream'])
 out[k]=min(t['margin'] for t in d['checks'])
assert len(out)==9
print(out)
face=load('records/face')
for k in ['flood','reverse','strong','buffer','shift','shiftReverse','suspended']:
 a=load('records/'+k);m=[x['area']*v for x,v in zip(face,a['loss'])]
 print(k,sum(m),sum(x['p'][2]*v for x,v in zip(face,m))/sum(m))
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox'])
 for width in [1190,390]:
  p=b.new_page(offline=True,viewport={'width':width,'height':950})
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(Path('River-Study.html').resolve().as_uri())
  assert '4 new' in p.inner_text('#reading')
  p.screenshot(path='River-Study.png' if width>400 else 'replay/mobile.png',full_page=True)
  for mode in ['still','strong','reverse','passive','suspended','flood']:
   p.select_option('#mode',mode)
   assert p.evaluate('document.body.scrollWidth<=innerWidth')
  p.click('#angle');p.click('#play');p.wait_for_timeout(360);p.click('#play')
  assert 0<int(p.input_value('#clock'))<60 and not errors
print('PASS')
