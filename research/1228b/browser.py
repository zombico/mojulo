"""Real Visit downloads in three independent offline Chromium processes."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import os, subprocess

root = Path(__file__).resolve().parent
# No frame can advance between a read and a snapshot. The game update and drawing
# paths, pause overlay and downloadable pages are the ones in the shipped file.
step = """stop => {
 const s=probe.run()
 for(let i=0;i<7200 && probe.mode()==='play';i++){
   const a=s.phase
   if(stop===1 && a===2 && s.shells.length)break
   if(stop===2 && a===4 && s.shells.length)break
   let x=0,z=-1,fire=false,boost=false
   if(a===0&&s.p.z<174||a===3&&s.p.z< -94)z=0
   if(a===2||a===4){
     fire=true;z=0;x=Math.sin(s.age*1.2)*.9
     if(a===4&&s.cycle>2.27&&s.cycle<3.14){boost=true;x=s.warning?.x>0?-1:1}
   }
   if(a===5)boost=s.age>1
   probe.update(1/60,{x,z,fire,boost})
 }
 if(probe.mode()==='play')probe.draw()
 return [probe.mode(),s.phase,s.shells.length]
}"""
views = """()=>{
 const before=JSON.stringify(MojuloVisit.snapshot())
 const result=[0,1,2,8,26,72].map(n=>{probe.limit(n);probe.draw();return probe.report()})
 if(before!==JSON.stringify(MojuloVisit.snapshot()))throw Error('Observer changed the mission')
 return result
}"""
def check_study(p):
    p.locator('#compare').click()
    assert p.evaluate('probe.mode()')=='study'
    assert p.evaluate('probe.light()')==2
    eye=p.evaluate('probe.eye()')
    for idx in (0,1,3,2):
        item=p.locator('#options button').nth(idx)
        item.click()
        assert p.evaluate('probe.light()')==idx
        assert item.get_attribute('aria-pressed')=='true'
        assert p.evaluate('probe.eye()')==eye
    shots=set()
    for _ in range(5):
        shots.add(tuple(p.evaluate('probe.eye()')))
        p.keyboard.press('ArrowRight')
    assert len(shots)==5 and p.evaluate('probe.eye()')==eye
    p.keyboard.press('Escape')
    assert p.evaluate('probe.mode()')=='home'
    print('PASS four lights on a fixed frame and five study cameras',flush=True)

def check_seats(p,generation):
    # The exact same drone round or Rhino mortar is still aloft after V,
    # glance, pause and button changes. Read actual rendered HUD words.
    assert p.evaluate("probe.view()")=='chase'
    seat=p.locator('#seat')
    assert seat.get_attribute('aria-pressed')=='false'
    before=p.evaluate('MojuloVisit.snapshot()')
    eye=p.evaluate('probe.eye()')
    p.evaluate("""()=>{
      const c=document.querySelector('#ui').getContext('2d')
      window.wordsDrawn=[]
      const original=c.fillText.bind(c)
      c.fillText=(word,...args)=>{wordsDrawn.push(String(word));original(word,...args)}
    }""")
    p.keyboard.press('v')
    assert p.evaluate('probe.view()')=='cockpit'
    assert seat.get_attribute('aria-pressed')=='true'
    assert p.evaluate("localStorage.getItem('mojulo.survey.camera.1')")=='cockpit'
    assert p.evaluate('MojuloVisit.snapshot()')==before
    assert p.evaluate("()=>{const [x,y,z]=probe.eye(),p=probe.run().p;return Math.abs(y-p.y-5.76)<1e-6&&Math.abs(Math.hypot(x-p.x,z-p.z)-1.185)<1e-6}")
    words=p.evaluate('wordsDrawn.slice()')
    assert 'HULL' in words and 'BOOST' in words and any(a.startswith('RHINO' if generation else 'GNAT') for a in words),words
    # An airborne round, camera, energy and the complete HUD must survive
    # all four exposures, including the transition back to baked light.
    cab_eye=p.evaluate('probe.eye()')
    for i in (3,0,1,2):
        p.evaluate('wordsDrawn.length=0')
        if i==0:
            p.locator('#solar').click()
        else:
            p.keyboard.press('l')
        assert p.evaluate('probe.light()')==i
        assert p.evaluate('MojuloVisit.snapshot()')==before
        assert p.evaluate('probe.eye()')==cab_eye
        assert p.evaluate('wordsDrawn.slice()')==words
    print('PASS relight in flight, unchanged mission, cockpit and HUD words', flush=True)
    if generation:
        assert 'CLEAR' in words,words
        # This disposable counterfactual only changes the blast location.
        # Always restore it before a snapshot, redraw or handoff.
        inside=p.evaluate("""()=>{
          const s=probe.run(),a=s.shells.find(a=>a.heavy),pos=a.to
          const read=d=>{
             a.to=s.p.clone();a.to.z+=d
             wordsDrawn.length=0;probe.draw()
             return wordsDrawn.slice()
          }
          try{return [read(12.799),read(12.801)]}
          finally{a.to=pos;probe.draw()}
        }""")
        assert any('BOOST SIDEWAYS' in a for a in inside[0]) and 'CLEAR' not in inside[0]
        assert 'CLEAR' in inside[1] and not any('BOOST SIDEWAYS' in a for a in inside[1])
    p.mouse.move(393,196)
    p.mouse.down(button='right')
    p.mouse.move(587,133,steps=3)
    assert not p.evaluate('probe.controls().fire')
    p.evaluate('()=>{wordsDrawn.length=0;probe.draw()}')
    assert p.evaluate('wordsDrawn.slice()')!=words
    p.mouse.up(button='right')
    assert p.evaluate('MojuloVisit.snapshot()')==before
    seat.click()
    assert p.evaluate("probe.view()")=='chase'
    assert p.evaluate('probe.eye()')==eye
    assert p.evaluate('MojuloVisit.snapshot()')==before
    p.evaluate("()=>{const c=document.querySelector('#ui').getContext('2d');delete c.fillText;delete window.wordsDrawn}")
    print('PASS cockpit, free look and chase on the same airborne projectile',flush=True)

def check_generator(p):
    # Start from the real Retry command. Use the actual movement control,
    # sample the painted bar and let the generator restart on its own.
    starts=p.evaluate("""()=>{
      const c=document.querySelector('#ui').getContext('2d')
      window.frameReading={words:[],bars:[]}
      const text=c.fillText.bind(c),rect=c.fillRect.bind(c)
      c.fillText=(word,...args)=>{frameReading.words.push(String(word));text(word,...args)}
      c.fillRect=(x,y,width,height)=>{
        if(height===11 && c.fillStyle instanceof CanvasGradient)frameReading.bars.push(width)
        rect(x,y,width,height)
      }
      window.spend=(n,on)=>{
        for(let i=0;i<n;i++)probe.update(1/60,{x:i%120<60?1:-1,z:0,boost:on,fire:false})
        const snapshot=JSON.stringify(MojuloVisit.snapshot())
        frameReading.words.length=frameReading.bars.length=0
        probe.draw()
        if(JSON.stringify(MojuloVisit.snapshot())!==snapshot)throw Error('HUD changed generator')
        const s=probe.run()
        if(frameReading.bars.length!==1)throw Error('Missing or duplicate generator')
        return [s.boost,!!s.empty,frameReading.words,frameReading.bars[0],c.canvas.width*620/c.canvas.height]
      }
      return spend(0,false)
    }""")
    assert starts[0]==1 and not starts[1] and starts[2].count('BOOST')==1
    full=starts[3]
    assert abs(full+6-starts[4]*.54)<.01
    for key,steps,on,low,out in [
        ('chase',180,True,True,False),('cockpit',0,False,True,False),
        ('cockpit',27,True,False,True),('chase',30,False,False,True),
        ('cockpit',32,False,False,True),('cockpit',1,False,False,False),
        ('chase',0,False,False,False),('chase',210,False,False,False)]:
        if p.evaluate("probe.view()")!=key:
            p.keyboard.press('v')
        level,blocked,words,width,_=p.evaluate("a=>spend(...a)",[steps,on])
        assert words.count('BOOST')==1 and ('LOW' in words)==low,words
        assert blocked==out and any(a.startswith('EN OUT') for a in words)==out,words
        assert abs(width-full*level)<1e-6,(width,level)
    assert level==1
    p.evaluate("""()=>{
      const c=document.querySelector('#ui').getContext('2d')
      delete c.fillText;delete c.fillRect;delete window.frameReading;delete window.spend
    }""")
    print('PASS both cameras, generator width, continuous draw, low, empty, restart and full',flush=True)

def inspect_hydra(p):
    p.locator('#inspect').click()
    assert p.evaluate('probe.mode()')=='inspect'
    assert p.locator('#back').inner_text().lower()=='menu'
    def at(t):
        return p.evaluate("""t=>{
          const a=document.getElementById('inspectTime')
          a.value=t;a.dispatchEvent(new Event('input'))
          window.testFrame(performance.now())
          return probe.lease()
        }""",t)
    closed=at(0)
    locked=at(2.25)
    charged=at(4.04)
    assert len(closed['fittings'])==4
    assert closed['open']==0 and locked['open']==charged['open']==1
    assert charged['charge']==1 and charged['scouts']==[1]
    assert at(4.29)['charge']==0 and at(5.9)['open']==0
    # Seek across the same discharge and switch observers. Child parts must
    # stay in core coordinates, independent of how many updates preceded it.
    for t in [3.1,4.04,4.11,4.26,5.27,6.1,0]:
        at(t)
    assert at(0)==closed and at(4.04)==charged
    p.locator('#viewRhino').click()
    assert at(4.04)['scouts']==[]
    p.locator('#viewGnat').click()
    for limit in [0,26]:
        p.evaluate('n=>probe.limit(n)',limit)
        assert at(4.04)['scouts']==[1]
        report=p.evaluate('probe.report()')
        assert report['frames'][0]['id']=='gnat0'
        assert report['hardware']==(2 if limit else 0)
    p.locator('#cycle').click()
    assert p.locator('#cycle').get_attribute('aria-pressed')=='true'
    p.locator('#back').click()
    assert p.evaluate('probe.mode()')=='home'
    print('PASS inspection, repeated seeks, independent cheek mounts and Gnat budgets',flush=True)

with TemporaryDirectory() as tmp, sync_playwright() as pw:
    dest=Path(tmp)/'pilot'
    subprocess.run(['node',root/'studio.mjs','new',dest],check=True,stdout=subprocess.DEVNULL)
    path=dest/'rev-0001/The-Survey.html'
    prior=None
    pathNames=os.getenv('SURVEY_BACKENDS','gl,gl,gl').split(',')
    assert len(pathNames)==3 and all(i in ('gl','webgpu','auto') for i in pathNames)
    for generation,api in enumerate(pathNames):
        flags=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage',
               '--disable-accelerated-2d-canvas','--js-flags=--max-old-space-size=350 --expose-gc']
        if api=='webgpu' and os.getenv('USE_SWIFTSHADER'):
            flags+=['--enable-unsafe-webgpu','--enable-features=Vulkan','--disable-vulkan-surface','--use-vulkan=swiftshader']
        elif api=='gl':
            flags+=['--single-process','--in-process-gpu','--no-zygote']
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=flags)
        try:
            p=b.new_page(viewport={'width':800,'height':420},offline=True,accept_downloads=True)
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)[:256]))
            p.on('console',lambda m:errors.append(m.text[:256]) if m.type=='error' else None)
            p.add_init_script('window.requestAnimationFrame=f=>{window.testFrame=f;return 0}')
            p.goto(path.resolve().as_uri()+'?verify&fast&'+api)
            p.wait_for_function('window.ready || document.querySelector("#loading").textContent.includes("Unable")',polling=100,timeout=60000)
            assert not errors,errors
            actual=p.evaluate('flightGPU.backend')
            assert api=='auto' or actual=={'webgpu':'WebGPU','gl':'WebGL 2'}[api],actual
            p.evaluate('()=>{if(window.gc) gc()}')
            assert p.evaluate('MojuloVisit.generation')==generation
            if generation==0:
                check_study(p)
                inspect_hydra(p)
                p.locator('#primary').click()
                assert p.evaluate('probe.mode()')=='film'
                p.evaluate("""()=>{const t=document.querySelector('#track');t.value=39;t.dispatchEvent(new Event('input'))}""")
                p.locator('#take').click()
            else:
                assert p.evaluate('MojuloVisit.snapshot()')==prior
                assert p.evaluate('probe.view()')=='chase'
                p.locator('#primary').click()
            assert p.evaluate('probe.mode()')=='play'
            result=p.evaluate(step,generation+1)
            if generation==2:
                assert result[:2]==['victory',5],result
                p.evaluate("""()=>{probe.newRun();for(let i=0;i<3600&&probe.mode()==='play';++i){
                  let s=probe.run();probe.update(1/60,{x:0,z:s.phase===2||s.phase===0&&s.p.z<174?0:-1,boost:false,fire:false})
                }}""")
                assert p.evaluate('probe.mode()')=='lost'
                p.locator('#primary').click()
                assert p.evaluate('probe.mode()')=='play'
                check_generator(p)
            else:
                assert result[1]==[2,4][generation] and result[2]>0,result
                check_seats(p,generation)
                if generation==0:
                    reports=p.evaluate(views)
                    for row in reports:
                        assert row['spent']==row['shaded']+2*row['fine']+row['hardware']<=row['limit']
                        assert sum(f['mode'] for f in row['frames'])==row['hardware']
                        assert row['prints']<=28
                        assert sum(row[k] for k in ('base','shaded','fine','hidden','fixed'))==36
                    assert reports[0]['hardware']==0
                    assert reports[1]['frames'][0]['mode']==1
                    assert reports[-1]['frames'][0]['mode']==2
                    assert reports[0]['triangles']<reports[-1]['triangles'],reports
                    print('Observer budgets',reports,flush=True)
                p.keyboard.press('Escape')
                p.locator('#seat').click()
                assert p.evaluate('probe.view()')=='cockpit'
                prior=p.evaluate('MojuloVisit.snapshot()')
                with p.expect_download(timeout=60000) as save:
                    p.locator('#handoff').click()
                path=Path(tmp)/('visit-'+str(generation+1)+'.html')
                save.value.save_as(path)
            assert not errors,errors
            p.evaluate('flightGPU.done()')
            if actual=='WebGPU':
                stats=p.evaluate('flightGPU.report()')
                assert not stats['faults'] and stats['depth']>0 and stats['frames']>0 and stats['triangles']>0,stats
                if generation!=2:assert stats['cabins']>0
                print('Native passes',stats,flush=True)
            assert not errors,errors
            print('Generation',generation,actual,result,flush=True)
        finally:
            b.close()
    print('PASS offline film, two saved combat visits, continuation, victory, loss and retry')
