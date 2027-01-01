"""Read the pinned study 18 exports, isolate playback files and exercise offline."""
import base64,json,sys,os,hashlib,subprocess,gzip,io
from pathlib import Path
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright
here=Path(__file__).resolve().parent
prev=json.loads((here/'../18/results.json').read_text())
base,out=map(lambda p:Path(p).resolve(),sys.argv[1:])
names=dict(game='Orchard-Night',architecture='The-Night-Archive',science='The-Long-Second',
           animation='The-Turning-Beacon',device='The-Reduction')
def sha(data):return hashlib.sha256(data).hexdigest()
inventory={}
for slot,files in prev['files'].items():
    folder=out/slot
    folder.mkdir(parents=True,exist_ok=True)
    main,extra={},{}
    for path,expected in files.items():
        rel=path.split('/',1)[1]
        src=base/names[slot]/rel if (base/names[slot]).exists() else base/slot/'state/data/outcomes'/path
        raw=src.read_bytes()
        assert sha(raw)==expected
        if rel in ('game.html','study.html','world.html','motion.mp4','model.stl') or rel.startswith(('levels/','assets/')):
            (folder/rel).parent.mkdir(parents=True,exist_ok=True)
            (folder/rel).write_bytes(raw)
            main[rel]=len(raw)
        else:extra[rel]=len(raw)
    assert sorted(p.relative_to(folder).as_posix() for p in folder.rglob('*') if p.is_file())==sorted(main)
    inventory[slot]=dict(playback=main,other=extra,bytes=sum(main.values()),
                         gzipSeparate=sum(len(gzip.compress((folder/p).read_bytes(),mtime=0)) for p in main))
print({k:v['bytes'] for k,v in inventory.items()},flush=True)
subprocess.run([sys.executable,here/'../18/device.py',out],check=True)
assert json.loads((out/'device.json').read_text())==prev['device']
def decode():
    return subprocess.check_output(['ffmpeg','-nostdin','-v','error','-threads','1','-i',out/'animation/motion.mp4','-f','framemd5','-'])
frames=decode()
assert frames==decode()
ids=[line.split(b',')[-1].strip() for line in frames.splitlines() if not line.startswith(b'#')]
assert len(ids)==60 and len(set(ids))==prev['uniqueFrames']
inventory['animation'].update(frames=len(ids),unique=len(set(ids)),decode=sha(frames))
inventory['device'].update(samples=prev['device']['samples'],intersections=prev['device']['intersections'],control=prev['device']['control'])
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog'])
    for slot in ['science','architecture']:
        science=slot=='science'
        url=next((out/slot).glob('*.html')).as_uri()+('' if science else '?t=500')
        pairs=[];errors=[];external=[]
        for attempt in range(2):
            p=b.new_page(viewport=dict(width=920,height=660) if science else dict(width=560,height=390),offline=True,service_workers='block')
            p.set_default_timeout(150000)
            p.on('pageerror',lambda e:errors.append(str(e)[:180]))
            p.on('request',lambda r:external.append(r.url[:120]) if r.url!=url and not r.url.startswith(('data:','blob:')) else None)
            p.on('websocket',lambda w:external.append(w.url[:120]))
            p.goto(url,wait_until='load')
            if science:
                if p.locator('#compare').get_attribute('aria-pressed')!='true':p.click('#compare')
                assert p.locator('article svg').count()==2
                p.click('#free')
                def view(x):
                    p.locator('input').fill(x)
                    assert p.locator('input').input_value()==x
                    return p.locator('main').screenshot()
                captures=[view('0'),view('44')]
                assert p.locator('output').inner_text()!='0 s'
            else:
                p.locator('.hud button').first.wait_for()
                p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
                # Read at the draw, before the browser can discard the GL buffer.
                pair=p.evaluate('''()=>{
                  const canvas=document.querySelector('canvas')
                  canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:120,bubbles:true,cancelable:true}))
                  const zoom=canvas.toDataURL()
                  document.querySelector('.hud button').click()
                  return [canvas.toDataURL(),zoom]
                }''')
                captures=[base64.b64decode(x.split(',')[1]) for x in pair]
            images=[Image.open(io.BytesIO(x)).convert('RGB') for x in captures]
            for idx,im in enumerate(images):
                im.save(out/f'{slot}-{attempt}-{idx}.png')
                assert len(im.getcolors(1<<24) or [])>50
            diff=ImageChops.difference(*images).convert('L')
            changed=sum(diff.histogram()[1:])
            assert changed>500
            pairs.append(dict(rgb=[sha(im.tobytes()) for im in images],size=images[0].size,changed=changed))
            print(slot,attempt,pairs[-1],errors,external,flush=True)
            p.close()
        assert not errors and not external
        inventory[slot].update(replays=pairs,errors=errors,external=external)
    b.close()
(out/'inventory.json').write_text(json.dumps(inventory,indent=2))
