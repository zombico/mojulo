"""Capture the nine comparison pairs from a directory of local exports."""
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.environ.get("CHROMIUM"),
        args=["--enable-unsafe-webgpu", "--enable-features=Vulkan",
              "--use-vulkan=swiftshader", "--enable-unsafe-swiftshader",
              "--use-angle=swiftshader"]
    )
    for name in sys.argv[2:] or "apartment shop vehicle wolf anime figure town sand mixed".split():
        field = name in ("sand", "mixed")
        errors = []
        page = browser.new_page(viewport={"width": 960, "height": 600})
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        if field:
            page.goto((root / "sand.html").as_uri() + "#" + name)
            page.wait_for_function("!!window.draw || !!document.title", timeout=90000)
            if page.title():
                raise RuntimeError(page.title())
        for index, side in enumerate(["before", "after"]):
            stem = root / f"{name}-{side}"
            if field:
                page.evaluate("s => window.draw(s)", 1-index)
            else:
                page.goto(stem.with_suffix(".html").as_uri(), timeout=90000)
                page.evaluate("""()=>new Promise(ok=>requestAnimationFrame(()=>
                    requestAnimationFrame(()=>requestAnimationFrame(ok))))""")
            page.screenshot(path=str(stem)+".png", timeout=90000)
            if errors:
                raise RuntimeError(errors)
        page.close()
    browser.close()
