"""Observe the camera on a temporary copy of the delivered Maple Court HTML."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import json
import sys


def trial(browser, url, entry):
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    page.context.set_offline(True)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)[:120]))
    page.add_init_script("""window.moves = [];
        document.addEventListener('mousemove', e => {
          if (e.movementX || e.movementY)
            moves.push([!!document.pointerLockElement,e.movementX,e.movementY]);
        },true);""")
    page.goto(url)
    page.wait_for_timeout(850)
    button = page.get_by_role("button", name="walk", exact=True)
    if entry in ("key", "hover-then-key"):
        if entry == "hover-then-key":
            button.hover()
            page.wait_for_timeout(500)
        button.focus()
        page.keyboard.press("Enter")
    elif entry == "click":
        button.click()
    else:
        button.hover()
        page.wait_for_timeout(500)
        page.mouse.down()
        page.mouse.up()
    page.wait_for_timeout(750)
    result = page.evaluate("""() => ({moves, locked: !!document.pointerLockElement,
        aim: readAim(), eye: readEye()})""")
    result.update(entry=entry, errors=errors)
    if entry == "key":
        page.keyboard.down("w")
        try:
            samples = page.evaluate("""async () => {
                const out = [readEye()];
                for (let i=0; i<220 && readEye()[1]<2.7; i++) {
                    await new Promise(requestAnimationFrame);
                    out.push(readEye());
                }
                return out;
            }""")
        finally:
            page.keyboard.up("w")
        page.wait_for_timeout(550)
        result.update(frames=len(samples), stopped=page.evaluate("readEye()"),
                      peak=max(pos[2] for pos in samples))
    page.close()
    return result


if __name__ == "__main__":
    source = Path(sys.argv[2]).read_text()
    anchor = "const WALK_CENTER ="
    assert source.count(anchor) == 1
    with TemporaryDirectory() as tmp, sync_playwright() as p:
        page_path = Path(tmp) / "observed.html"
        page_path.write_text(source.replace(anchor, """
          window.readEye = () => camera.position.toArray();
          window.readAim = () => [walkYaw, walkPitch];
        """ + anchor))
        browser = p.chromium.launch(executable_path=sys.argv[1], args=[
            "--no-sandbox", "--enable-unsafe-swiftshader", "--use-gl=angle",
            "--use-angle=swiftshader", "--disable-background-networking"])
        print(json.dumps([trial(browser, page_path.as_uri(), method)
                          for method in ("key", "click", "hover-then-click", "hover-then-key")], indent=2))
        browser.close()
