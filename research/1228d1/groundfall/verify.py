from render import *
try:
 call,ev=openViewer()
 log={}
 def run(expr):
  ev('window.gc?.();'+expr)
  assert ev('study.check()')==0
 def click(selector):
  run(f'document.querySelector({json.dumps(selector)}).click()')
 def snap(key):
  q=ev('({v:study.config().version,t:study.config().t,clip:study.config().clip,actor:study.config().actor,mid:study.pose().walk?.mid,feet:study.ground().legs.map(q=>[q.foot.state,q.foot.gap,q.bend,...q.ankle])})')
  log[key]=q
  print(key,q['t'],q['v'],flush=True)
  return q
 p=snap('pass')
 assert p['feet'][0][0]=='Air' and p['feet'][1][0]=='Flat' and p['mid'][0]>90
 click('[data-version="centre"]')
 base=snap('centre')
 assert abs(base['mid'][0])<.001 and base['t']==p['t']
 assert all(a[3:]==b[3:] for a,b in zip(base['feet'],p['feet']))
 click('[data-version="14"]')
 click('#reverse')
 assert abs(snap('mirror')['mid'][0]+p['mid'][0])<.001
 click('[data-frame="11"]')
 still(ev,dict(t=1.86,yaw=-87),'foot')
 click('[data-stop="2.65"]')
 assert snap('strike')['feet'][1][0]=='Heel'
 click('[data-stop="3.09"]')
 assert snap('receive')['feet'][1][0]=='Flat'
 click('[data-frame="7"]')
 for actor,clip in [('Erik','long'),('Anika','diagonal'),('Ren','soft')]:
  click('[data-actor="'+actor+'"]')
  click('[data-clip="'+clip+'"]')
  state=snap(clip)
  assert state['actor']==actor and state['clip']==clip
 run("document.getElementById('stride').value=380;document.getElementById('stride').dispatchEvent(new Event('input'))")
 assert ev('study.pose().walk.length')==380
 for clip in ['push','rise']:
  run("document.getElementById('legacy').value='"+clip+"';document.getElementById('legacy').dispatchEvent(new Event('change'))")
  assert snap(clip)['clip']==clip
 click('#reset')
 click('[data-stop="4.4"]')
 assert ev("document.getElementById('play').textContent")=='Replay'
 click('#play')
 time.sleep(2.4)
 click('#play')
 assert 0<snap('replayed')['t']<4.4
 Path('ui-ok.json').write_text(json.dumps(log,indent=2))
finally:close()
