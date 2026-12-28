"""Optional paired Chromium check. Use BROWSER to supply a Chromium binary."""
import json
import os
import statistics
import subprocess
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
probe = """t => {
  const ctx = document.getElementById("scene").getContext("2d")
  function run(policy){
    const start = performance.now()
    const {state,meter} = bench.draw(t,policy)
    const image = new Uint32Array(ctx.getImageData(0,0,1440,890).data.buffer)
    return {ms:performance.now()-start,state,meter,image}
  }
  const first = Math.round(t*10)%2===0
  const a=first?run("before"):run("after"), b=run(first?"after":"before")
  const ref=first?a:b, light=first?b:a, reuse=run("reuse")
  const mismatch=q=>JSON.stringify(q.state)!==JSON.stringify(ref.state)
  if(mismatch(light)||mismatch(reuse))throw Error("world changed at "+t)
  const {base,mirror,crest}=light.meter
  if(base+mirror+crest>ref.meter.base)throw Error("over budget")
  let changed=0
  for(let i=0;i<ref.image.length;i++){
    if(ref.image[i]!==reuse.image[i])throw Error("reuse mismatch at "+t+" pixel "+i)
    if(ref.image[i]!==light.image[i])changed++
  }
  return {t,before:ref.ms,after:light.ms,changed}
}"""

with tempfile.TemporaryDirectory() as temp, sync_playwright() as pw:
    subprocess.run(["node",root.parent/"moonseed/build.mjs",temp,"--gpu"],check=True)
    html = (Path(temp)/"Moonseed-A-Second-Light.html").read_text()
    # Run the actual bundled renderer without controls, layout or a second display.
    entry = html.split('<script type="module">')[1].splitlines()[0]
    url = Path(temp)/"probe.html"
    url.write_text('<canvas id="scene" width="1440" height="890"></canvas>'
                   '<script type="module">'+entry+'\nwindow.bench=renderer()</script>')
    rows = []
    for start in range(0,40,10):
        browser = pw.chromium.launch(executable_path=os.getenv("BROWSER"),args=[
            "--disable-gpu","--disable-accelerated-2d-canvas","--disable-dev-shm-usage",
            "--no-zygote","--single-process","--js-flags=--expose-gc"])
        page = browser.new_page()
        page.goto(url.as_uri())
        page.wait_for_function("!!window.bench")
        for i in range(start,start+10):
            rows.append(page.evaluate(probe,i/10))
            print(json.dumps(rows[-1]),flush=True)
            page.evaluate("window.gc?.()")
        print(browser.version,page.evaluate("bench.stats()"),flush=True)
        browser.close()
    assert any(row["changed"] for row in rows)
    for key in ("before","after"):
        values = [row[key] for row in rows]
        print(key, "sum ms",sum(values),"median ms",statistics.median(values))
