"""Run against candidate standalone pages. Requires Python Playwright and Node."""
from pathlib import Path
import argparse
import hashlib
import json
import os
import subprocess
from playwright.sync_api import sync_playwright

here = Path(__file__).resolve().parent
cli = argparse.ArgumentParser()
cli.add_argument("files", nargs="*", type=Path)
cli.add_argument("--out", type=Path, default=Path("coast-check"))
cli.add_argument("--frames", action="store_true")
args = cli.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
cases = json.loads(subprocess.check_output(["node", here / "oracle.mjs"]))
exercise = (here / "examine.js").read_text()
flags = ["--enable-unsafe-webgpu", "--enable-unsafe-swiftshader",
         "--use-angle=swiftshader", "--use-vulkan=swiftshader",
         "--enable-features=Vulkan", "--disable-vulkan-surface"]
# Record WebGPU submission separately from availability of an adapter.
instrument = """
window.proof={submitted:0, errors:[]};
if(window.GPUQueue){
  const submit = GPUQueue.prototype.submit;
  GPUQueue.prototype.submit=function(...args){
    const v=submit.apply(this,args);
    window.proof.submitted++;
    window.queueUsed=this;
    return v;
  };
  const get=GPUAdapter.prototype.requestDevice;
  GPUAdapter.prototype.requestDevice=async function(...args){
    const device=await get.apply(this,args);
    proof.backend=this.info?.architecture;
    device.addEventListener("uncapturederror",e=>proof.errors.push(e.error.message));
    return device;
  };
}
"""
def check(browser, path):
    name = path.stem
    print("Examining",path,flush=True)
    urls, errors = [], []
    def boot():
        pg = browser.new_page(viewport=dict(width=1000, height=620), offline=True)
        pg.add_init_script(instrument)
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.on("request", lambda r: urls.append(r.url) if r.url.startswith(("http:", "https:")) else None)
        pg.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        pg.goto(path.resolve().as_uri())
        try:
            pg.wait_for_function("window.ready && proof.submitted>0",timeout=45000)
        except Exception:
            print(errors,pg.evaluate("window.proof"))
            raise
        pg.evaluate("async()=>{coast.pause(true);await queueUsed.onSubmittedWorkDone()}")
        return pg
    pg=boot()
    initial=pg.evaluate("coast.state()")
    # Doorway location is deliberately local to the specimen.
    room_x={73613:2.2,37265:.55}[initial["seed"]]
    report=pg.evaluate(exercise, dict(cases=cases,roomX=room_x))
    save=report.pop("save")
    (args.out/(name+"-walk.json")).write_text(json.dumps(save,indent=2))
    report["sha256"]=hashlib.sha256(path.read_bytes()).hexdigest()
    report["seed"]=initial["seed"]
    report["sourceSteps"]=sum(report["reference"].values())
    if args.frames:
        for view in ["approach","shore","threshold","interior","tracks"]:
            pg.evaluate("""async view=>{
              const n=proof.submitted;
              coast.view(view);
              for(let i=0;i<8&&n===proof.submitted;i++)
                await new Promise(requestAnimationFrame);
              if(n===proof.submitted) throw Error("preview did not update");
              await queueUsed.onSubmittedWorkDone();
            }""",view)
            pg.wait_for_timeout(240)
            pg.screenshot(path=args.out/(name+"-"+view+".png"),timeout=60000)
    proof=pg.evaluate("window.proof")
    assert proof["submitted"] and not proof["errors"], proof
    report["adapter"]=proof.get("backend")
    pg.close()
    # A genuinely fresh document, no local storage, no network.
    pg=boot()
    got=pg.evaluate("v=>{coast.load(v);coast.pause(true);return coast.state()}",save)
    assert got==save, "fresh document differs after restoration"
    pg.evaluate("async()=>{await new Promise(requestAnimationFrame);await queueUsed.onSubmittedWorkDone()}")
    assert not pg.evaluate("proof.errors"),pg.evaluate("proof.errors")
    label = {73613:"A",37265:"B"}[report["seed"]]
    old, edited = [json.loads((here/"saves"/(label+"-"+part+".json")).read_text())
                   for part in ("walk","after")]
    assert edited == dict(old, weather="clear", softness=.3)
    assert old["softness"] == .9
    report["handoff"] = pg.evaluate("""({old,edited})=>{
      const count=old.marks.length;
      function next(v){
        coast.load(v);coast.pause(true);
        const original=coast.state();
        if(JSON.stringify(original.marks)!==JSON.stringify(old.marks) ||
           original.time!==old.time || original.x!==old.x || original.z!==old.z ||
           original.weather!=='clear'|| original.softness!==v.softness)throw Error('changed during load');
        coast.advance(50,'KeyW');
        return coast.state().marks.slice(count).map(m=>m.strength);
      }
      const control=next({...old,weather:'clear'}), treatment=next(edited);
      if(!control.length||control.length!==treatment.length||
         control.some((x,i)=>Math.abs(x-3*treatment[i])>1e-8))throw Error('unexpected future mark strength');
      return {retained:count, control, treatment};
    }""",dict(old=old,edited=edited))
    pg.close()
    assert not urls and not errors,(urls,errors)
    report.update(coldReload=True,networkRequests=urls,webgpuSubmitted=True)
    print(json.dumps(report),flush=True)
    (args.out/(name+".json")).write_text(json.dumps(report,indent=2)+"\n")
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=flags)
    for path in args.files or sorted(here.glob("Coast-*.html")):
        check(browser,path)
    browser.close()
