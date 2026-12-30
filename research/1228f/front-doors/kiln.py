"""Measure a keyboard approach in offline copies with read-only camera telemetry."""
from pathlib import Path
import json,sys,tempfile
from playwright.sync_api import sync_playwright
with sync_playwright() as api, tempfile.TemporaryDirectory() as tmp:
    browser = api.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    for lane, x in enumerate([2.19,1.85,1.69],1):
        src = Path(sys.argv[lane+1])
        tmpfile=Path(tmp)/'check.html'
        html=src.read_text()
        assert html.count('const WALK_CENTER =')==1
        tmpfile.write_text(html.replace('const WALK_CENTER =', 'window.readEye = () => camera.position.toArray(); const WALK_CENTER ='))
        page=browser.new_page(viewport=dict(width=720,height=480))
        page.context.set_offline(True)
        page.goto(tmpfile.as_uri())
        page.get_by_role('button',name='walk',exact=True).click()
        page.wait_for_timeout(400)
        path=page.evaluate("""async kiln => {
            const pts = [readEye()];
            const fire = (type, code) => window.dispatchEvent(new KeyboardEvent(type,{code}));
            for(let i=0;i<60;i++){
                let [x,y,z] = readEye();
                if(Math.abs(x-kiln)<0.25 && y>=-0.18) break;
                let keys = [];
                if(x<kiln-0.05) keys.push('KeyD');
                if(y<0 && x>kiln-0.4) keys.push('KeyW'); if(y>0.25) keys.push('KeyS');
                for(const k of keys) fire('keydown',k);
                await new Promise(requestAnimationFrame);
                for(const k of keys) fire('keyup',k);
                pts.push(readEye());
            }
            return pts;
        }""", x)
        last=path[-1]
        print(json.dumps(dict(lane=lane,frames=len(path)-1,start=path[0],end=last,goalX=x,peakZ=max(q[2] for q in path))),flush=True)
        assert abs(last[0]-x)<0.25 and -0.18<=last[1]<0.65 and all(abs(p[2]-1.7)<0.05 for p in path)
        page.close()
    browser.close()
