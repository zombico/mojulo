"""Exercise standalone copies with only inputs. Record actions and outcomes separately."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
root=Path(sys.argv[1]).resolve()
src=Path(sys.argv[2])
recipe=json.loads(next((src/'recipe').glob('*-level-*.json')).read_text())
items,_,goal=recipe['game']['mechanics']
pts=[p['at'] for p in items['pickups']]+[goal['at']]
runs={'visible':[0,1,4,2,4],'boundary':[0,1,4,2,4],'repeat':[0,1,4,2,4],'empty':[4],'full':[0,1,2,3,4],
      'optional':[4],'harvest':[0,1,2,3,4],'exact':[0,1,2,4]}
args=['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog']
def log(*a):print(*a,flush=True)
def run(case):
    name=case.removeprefix("lean-")
    html='Control.html' if name in ('optional','harvest') else 'Orchard-Night.html'
    if case!=name:
        assert name not in ('optional','harvest')
        html='Orchard-Lite.html'
    entry=root/'build'/html
    context=b.new_context(viewport=dict(width=620,height=400),offline=True,service_workers='block')
    p=context.new_page()
    errors=[];external=[]
    p.set_default_timeout(140000)
    p.on('pageerror',lambda e:(log(str(e)[:160]),errors.append(str(e)[:160])))
    p.on('request',lambda r:external.append(r.url[:180]) if not r.url.startswith(('data:','blob:','about:')) and r.url!=entry.as_uri() else None)
    p.on('websocket',lambda w:external.append(w.url[:180]))
    p.add_init_script("window.addEventListener('message',e=>{if(e.data?.moj==='game-outcome') window.receipt=e.data.envelope})")
    if name in ('boundary','empty','full'):
        c=context.new_cdp_session(p)
        c.send('Profiler.enable')
        c.send('Profiler.startPreciseCoverage',dict(callCount=True,detailed=True))
    p.goto(entry.as_uri())
    p.get_by_role('button',name='play',exact=True).click()
    p.wait_for_function("document.querySelector('iframe').src.startsWith('blob:')")
    f=p.frames[-1]
    f.wait_for_function('!!(window.__mojCtrl && window.__mojGame && window.__mojBus)')
    wait='()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))'
    f.evaluate(wait)
    if name=='visible':
        p.wait_for_function('document.getElementById("veil").style.display==="none"')
        assert f.evaluate("document.querySelector('#wrap').getBoundingClientRect().bottom<=innerHeight")
        p.screenshot(path=root/(case+'-start.png'))
        try:level=context.new_cdp_session(f)
        except Exception:level=context.new_cdp_session(p)
        level.send('Profiler.enable')
        level.send('Profiler.startPreciseCoverage',dict(callCount=True,detailed=True))
    log(name,'ready',f.locator('body').inner_text()[:115])
    if name in ('boundary','repeat'):p.screenshot(path=root/(case+'-start.png'))
    trace=[]
    for i,j in enumerate(runs[name]):
        response=f.evaluate("""([x,y])=>{
          const c=window.__mojCtrl,t=c.world.entities.find(e=>e.id==='player').transform
          for(let n=0;n<=600;n++){
            const dx=x-t.pos[0],dy=y-t.pos[1],a=Math.atan2(dy,dx)-t.heading
            const diff=Math.atan2(Math.sin(a),Math.cos(a))
            if(n===600||Math.hypot(dx,dy)<.44)return {n,pos:t.pos.slice(),distance:Math.hypot(dx,dy)}
            c.step(1/30,{turn:Math.max(-1,Math.min(1,-diff*6)),forward:Math.abs(diff)<.35?1:0})
          }
        }""",pts[j])
        response['target']=j
        assert response['distance']<.45
        if j!=4 or name=='empty' or i<len(runs[name])-1:
            f.evaluate(wait)
            response['observed']=f.evaluate("""()=>({bag:window.__mojBus.state.vars['held:bag:apple'],
              picked:window.__mojBus.state.vars['run:apple'],ended:!!window.__mojGame.envelope})""")
            if j==4:
                p.screenshot(path=root/(case+'-blocked.png'))
                assert not p.evaluate('!!window.receipt')
                if name=='visible':
                    coverage=level.send('Profiler.takePreciseCoverage')['result']
                    (root/(case+'-level.coverage')).write_text(json.dumps(coverage))
                    level.send('Profiler.stopPreciseCoverage')
        trace.append(response)
        log(name,j,response)
    if name!='empty':
        p.wait_for_function('!!window.receipt',timeout=35000)
        p.get_by_text('cleared',exact=True).first.wait_for(timeout=25000)
    text=p.locator('body').inner_text()
    receipt=p.evaluate('window.receipt')
    if name!='empty':p.screenshot(path=root/(case+'-end.png'))
    if name in ('boundary','empty','full'):
        raw=c.send('Profiler.takePreciseCoverage')['result']
        (root/(case+'.coverage')).write_text(json.dumps(raw))
        c.send('Profiler.stopPreciseCoverage')
    save="""()=>Object.values(localStorage).flatMap(s=>{try{const x=JSON.parse(s);return x?.runLog?[x]:[]}catch{return []}})"""
    state=p.evaluate(save)
    reload=None
    if name in ('boundary','repeat','empty','visible'):
        p.reload()
        p.get_by_role('button',name='play',exact=True).wait_for()
        reload=dict(same=state==p.evaluate(save),title=p.locator('body').inner_text())
        if name=='visible':
            p.screenshot(path=root/(case+'-reopen.png'))
            p.get_by_role('button',name='play',exact=True).click()
            p.wait_for_function("document.querySelector('iframe').src.startsWith('blob:')")
            again=p.frames[-1]
            again.wait_for_function('!!(window.__mojCtrl && window.__mojGame && window.__mojBus)')
            again.evaluate(wait)
            reload['newRun']=again.evaluate("()=>({bag:window.__mojBus.state.vars['held:bag:apple'],picked:window.__mojBus.state.vars['run:apple']})")
    result=dict(trace=trace,save=state,reopen=reload,receipt=receipt,text=text[:180],errors=errors,external=external)
    (root/(case+'.json')).write_text(json.dumps(result,indent=2))
    log(name,'done',text[:90],reload,errors,external)
    context.close()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=args)
    for name in sys.argv[3:]:run(name)
    b.close()
