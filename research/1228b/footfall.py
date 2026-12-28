"""Render the same camera study against any Survey page.
BROWSER=/path/to/chromium python3 footfall.py path/to/The-Survey.html frames [width] [footfall|hydra|pilot|boost|sunlight|sunlight-board]
"""
import base64, os, pathlib, sys, tempfile, time
from see import openScene, sync_playwright

def take(path,dest,width=1280,study='footfall'):
    if study not in ('footfall','hydra','pilot','boost','sunlight','sunlight-board'):
        raise ValueError('Unknown study')
    inserted=pathlib.Path(__file__).with_name(study+"-reel.js").read_text()
    if study=='sunlight':
        inserted=pathlib.Path(__file__).with_name("boost-reel.js").read_text()+"\n"+inserted
    src=pathlib.Path(path).read_text()
    split="}catch(e){document.querySelector('#loading')"
    if src.count(split)!=1:
        raise ValueError("This is not a compatible Survey page")
    dest=pathlib.Path(dest)
    dest.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        page=pathlib.Path(tmp)/"reel.html"
        page.write_text(src.replace(split,inserted+"\n"+split))
        os.environ['FILM']=str(page)
        t0=time.monotonic()
        faults=[]
        cuts=[0,96,192,288] if study=='boost' else [0,132,204,324,384]
        if study=='sunlight':
            cuts=[0,144,288,432]
        if study=='sunlight-board':
            cuts=[0,1]
        for start,end in zip(cuts,cuts[1:]):
            if all((dest/("f%04d.jpg"%i)).exists() for i in range(start,end)):
                continue
            browser,pg=openScene(pw,width,round(width*9/16) if study in ('pilot','boost','sunlight','sunlight-board') else round(width*600/1280))
            pg.on("pageerror",lambda e:faults.append(str(e)))
            pg.on("console",lambda msg:faults.append(msg.text) if msg.type=='error' else None)
            try:
                for i in range(start,end):
                    buf=base64.b64decode(pg.evaluate('v=>window.special(v)',i/24))
                    if len(buf)<10000 or faults:
                        raise RuntimeError([i,len(buf),faults[:1]])
                    (dest/("f%04d.jpg"%i)).write_bytes(buf)
                    if i%10==0:
                        pg.evaluate('()=>{if (window.gc) gc()}')
                    if i%24==0:
                        print(i,round(time.monotonic()-t0,1),flush=True)
            finally:
                browser.close()
        print(cuts[-1],"frames",round(time.monotonic()-t0,1),flush=True)

if __name__=="__main__":
    take(*sys.argv[1:3],int(sys.argv[3]) if len(sys.argv)>3 else 1280, *sys.argv[4:])
