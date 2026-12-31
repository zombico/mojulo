"""Use the browser's actual display clock. Time the stage, including posing.
The one-pixel read at each complete scene forces software rendering to finish.
"""
import sys,os,json
from playwright.sync_api import sync_playwright
from compare import harness,out

# Keep the same GL counters, without overriding the display callbacks or time.
real=harness[:harness.index('  const queue')]+harness[harness.index('  window.log=[]'):]
real=real.replace('bytes:bytes-b,t}', 'bytes:bytes-b,t:performance.now()}')
real=real.replace('448px','336px').replace('312px','234px')
real=real.replace('log.push(row)','row.t=performance.now();log.push(row)')
def natural(pw,name):
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=['--disable-dev-shm-usage',
        '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog'])
    p=b.new_page(viewport=dict(width=336,height=234),offline=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:180]))
    p.add_init_script(real+"""
      if(parent!==window)addEventListener('message',e=>{
        if(e.source===parent && e.data?.motion){window.started=performance.now();log.length=0}
      },true)
    """)
    p.goto((out/name/'player.html').as_uri(),timeout=120000)
    def ready():p.wait_for_selector('body:not(.busy) [data-motion]',timeout=120000)
    ready()
    f=p.frames[-1]
    f.evaluate("begin(false)")
    rows=[]
    for tick in range(1,4):
        p.get_by_role('button',name='Wait one turn',exact=True).evaluate('b=>b.click()')
        ready()
        receipt=json.loads(p.locator('[data-motion]').get_attribute('data-motion'))
        frames=f.evaluate('log.slice()')
        ends=[i for i,r in enumerate(frames) if r['bytes']]
        assert len(ends)==6 and receipt['index']==tick*6,(frames,receipt)
        frames=frames[:ends[-1]+1]
        row=dict(path=name,tick=tick,shared=receipt.get('shared',0),actors=receipt['actors'],
           renders=len(frames),draws=sum(f['draws'] for f in frames),bytes=sum(f['bytes'] for f in frames),
           ms=round(frames[-1]['t']-f.evaluate('window.started'),2))
        assert row['bytes']==receipt['bytes']
        rows.append(row)
        print(name,tick,row['renders'],row['draws'],row['ms'],flush=True)
    assert not errors,errors
    b.close()
    return rows
with sync_playwright() as pw:
    visits=[]
    for target in ['base','final','final','base']:
        visit=natural(pw,target)
        if visits:assert [r['actors'] for r in visit]==[r['actors'] for r in visits[0]]
        visits.append(visit)
        (out/'live.json').write_text(json.dumps([[{k:v for k,v in row.items() if k!='actors'}
            for row in items] for items in visits],indent=2)+'\n')
