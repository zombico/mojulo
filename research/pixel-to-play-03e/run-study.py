"""Run with Playwright and Chromium. Optionally set CHROMIUM to a local executable."""
import base64, json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

page_url = Path(sys.argv[1] if len(sys.argv)>1 else "Kurotani-03E.html").resolve().as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
    for village in ("cedar","slate","plate"):
        page=browser.new_page(viewport={"width":768,"height":432})
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)[:500]))
        page.on("console",lambda m:errors.append(m.text[:500]) if m.type=="error" else None)
        page.add_init_script("window.requestAnimationFrame=f=>{window.drawOnce=f;return 0}")
        page.goto(page_url+"#"+village)
        page.evaluate('document.body.classList.add("clean")')
        page.wait_for_function("!!window.study",polling=100)
        if village=="plate":
            data=page.evaluate(Path("plate.js").read_text())
            Path("Kurotani-03E.png").write_bytes(base64.b64decode(data.split(",")[1]))
        else:
            results=page.evaluate(Path("replay.js").read_text(),village)
            assert all(row['bakes']==1 for row in results)
            assert results[8]['powerDelta']>0 and results[9]['powerDelta']==0
            Path(village+"-rerun.json").write_text(json.dumps(results,indent=1))
        if errors:raise RuntimeError(errors)
        page.close()
    browser.close()
