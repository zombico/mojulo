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
 const result=[0,8,26,72].map(n=>{probe.limit(n);probe.draw();return probe.report()})
 if(before!==JSON.stringify(MojuloVisit.snapshot()))throw Error('Observer changed the mission')
 return result
}"""
with TemporaryDirectory() as tmp, sync_playwright() as pw:
    dest=Path(tmp)/'pilot'
    subprocess.run(['node',root/'studio.mjs','new',dest],check=True,stdout=subprocess.DEVNULL)
    path=dest/'rev-0001/The-Survey.html'
    prior=None
    for generation in range(3):
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=[
            '--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader',
            '--single-process','--in-process-gpu','--no-zygote'])
        try:
            p=b.new_page(viewport={'width':800,'height':420},offline=True,accept_downloads=True)
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)[:256]))
            p.on('console',lambda m:errors.append(m.text[:256]) if m.type=='error' else None)
            p.add_init_script('window.requestAnimationFrame=f=>{window.testFrame=f;return 0}')
            p.goto(path.resolve().as_uri()+'?verify&fast')
            p.wait_for_function('window.ready || document.querySelector("#loading").textContent.includes("Unable")',polling=100,timeout=60000)
            assert not errors,errors
            assert p.evaluate('MojuloVisit.generation')==generation
            if generation==0:
                p.locator('#primary').click()
                assert p.evaluate('probe.mode()')=='film'
                p.evaluate("""()=>{const t=document.querySelector('#track');t.value=39;t.dispatchEvent(new Event('input'))}""")
                p.locator('#take').click()
            else:
                assert p.evaluate('MojuloVisit.snapshot()')==prior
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
            else:
                assert result[1]==[2,4][generation] and result[2]>0,result
                if generation==0:
                    reports=p.evaluate(views)
                    for row in reports:
                        assert row['spent']==row['shaded']+2*row['fine']<=row['limit']
                        assert sum(row[k] for k in ('base','shaded','fine','hidden','fixed'))==36
                    assert reports[0]['triangles']<reports[-1]['triangles'],reports
                    print('Observer budgets',reports,flush=True)
                p.keyboard.press('Escape')
                prior=p.evaluate('MojuloVisit.snapshot()')
                with p.expect_download(timeout=60000) as save:
                    p.locator('#handoff').click()
                path=Path(tmp)/('visit-'+str(generation+1)+'.html')
                save.value.save_as(path)
            assert not errors,errors
            print('Generation',generation,result,flush=True)
        finally:
            b.close()
    print('PASS offline film, two saved combat visits, continuation, victory, loss and retry')
