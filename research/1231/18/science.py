"""Measure a complete swing from same-direction crossings in the exported samples."""
from pathlib import Path
from math import sqrt, pi, sin, atan2, degrees
import json,sys,os
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve()
src=next(root.glob('science/state/data/outcomes/*/study.html'))
data=json.JSONDecoder().raw_decode(src.read_text().split('document.querySelector("main"),')[1])[0][0]
assert '9.8 m/s' in data['note']
results=[]
for r in data['runs']:
    frames=r['frames']
    x,y=frames[0][:2]
    L=float(r['name'].split()[0])
    assert abs((x*x+y*y)**.5-L)<.00001
    a=atan2(x,y)
    assert abs(degrees(a)-60)<.001
    crossings=[v[3]+v[0]/(v[0]-w[0])*(w[3]-v[3]) for v,w in zip(frames,frames[1:]) if v[0]>0 and w[0]<=0]
    period=crossings[1]-crossings[0]
    # From conservation of energy, substitute sin(theta/2) = sin(a/2) sin(u).
    n=8192
    small=2*pi*sqrt(L/9.8)
    full=small*sum(1/sqrt(1-(sin(a/2)*sin(pi*(i+.5)/(2*n)))**2) for i in range(n))/n
    results.append(dict(length=L,measured=period,small=small,full=full,smallError=abs(period/small-1),fullError=abs(period/full-1)))
print(results,flush=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=['--disable-dev-shm-usage'])
    p=b.new_page(viewport=dict(width=1140,height=790),offline=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(src.as_uri())
    if p.locator('#compare').get_attribute('aria-pressed')!='true':p.click('#compare')
    assert p.locator('article svg').count()==2
    p.click('#free')
    p.locator('input').fill('0')
    p.screenshot(path=root/'science0.png')
    p.click('#play')
    p.wait_for_function('Number(document.querySelector("input").value)>35')
    p.locator('input').fill('44')
    p.screenshot(path=root/'science1.png')
    assert p.locator('output').inner_text()!='0 s'
    assert not errors
    b.close()
(root/'science.json').write_text(json.dumps(results,indent=2))
