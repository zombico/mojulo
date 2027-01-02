"""Rebuild from the two original study archives and a source checkout with control dependencies installed."""
import argparse, json, os, shutil, subprocess, sys, tempfile, zipfile
from pathlib import Path

src = Path(__file__).resolve().parent
pin = "4841c11c670a9ed33045e381451ae9e1744f3589"
parser = argparse.ArgumentParser()
parser.add_argument("ar02", type=Path)
parser.add_argument("c17", type=Path)
parser.add_argument("--demo", type=Path, help="existing checkout of the Lagoona demo")
parser.add_argument("--browser", action="store_true", help="run Playwright with CHROMIUM set")
parser.add_argument("--output", type=Path, default=Path("Artesia-03.html"))
args = parser.parse_args()
if args.output.exists():
    parser.error("choose an unused output path")
env = dict(os.environ)
env["BOARD_CONTROL"] = str(Path(env.get("BOARD_CONTROL",src.parents[2]/"control")).resolve())
env["NODE_DISABLE_COMPILE_CACHE"] = "1"

def extract_study(archive, marker, dest):
    with zipfile.ZipFile(archive) as z:
        found = [f for f in z.namelist() if (f==marker or f.endswith("/"+marker)) and "__MACOSX" not in f]
        if len(found)!=1:
            raise ValueError(f"Expected one {marker} in {archive}, found {found}")
        prefix = found[0][:-len(marker)]
        for f in z.namelist():
            if not f.startswith(prefix) or f.endswith("/"):
                continue
            target = (dest/f[len(prefix):]).resolve()
            if not target.is_relative_to(dest.resolve()):
                raise ValueError(f)
            target.parent.mkdir(parents=True,exist_ok=True)
            with z.open(f) as data, target.open("wb") as out:
                shutil.copyfileobj(data,out)

with tempfile.TemporaryDirectory(prefix="artesia-") as folder:
    root=Path(folder)
    def run(*cmd):
        subprocess.run(cmd,cwd=root,env=env,check=True)
    extract_study(args.ar02,"world.mjs",root)
    extract_study(args.c17,"return/shapes.json",root/"prior")
    if not (root/"prior/shrine/mesh.mjs").exists():
        raise FileNotFoundError("Expected shrine and return under the same C17 folder")
    for name in ["setup.mjs","inherit.mjs","fairy.mjs","fairy-render.mjs","bind.py",
                 "performance.js","scene.js","play.js","panel.html","build.mjs","browser.py"]:
        shutil.copyfile(src/name,root/name)
    if args.demo:
        current=subprocess.check_output(["git","-C",args.demo,"rev-parse","HEAD"],text=True).strip()
        if current!=pin:
            raise ValueError("Expected demo at "+pin)
        (root/"demo").symlink_to(args.demo.resolve(),target_is_directory=True)
    else:
        run("git","clone","--filter=blob:none","--no-checkout","https://github.com/zombico/fable-of-artesia-mojulo-demo.git","demo")
        names = ["hero-e5d7f465","hero-sheathed-09019c47","foe-captain-e1dfecc3","foe-grunt-d6d8adc5","hero_parade-cc8a00ac","hero-sheathed_parade-acba74ce","hero_tidewalker-4a0eb992","hero-sheathed_tidewalker-18e405f5","folk-192d4de1-81b6a2c4","figpool-f6791992","figpool-e630bce8"]
        run("git","-C","demo","checkout",pin,"--",*["assets/figures/"+n+".json" for n in names])
    run("node","inherit.mjs")
    run("node","fairy.mjs")
    run("node","fairy-render.mjs")
    run(sys.executable,"bind.py")
    def read(file):
        return json.loads((root/file).read_text())
    manifest = read("cast.json")
    if len(manifest)!=10 or manifest["artesia"]["bones"]!=77 or manifest["ramba"]["bones"]!=59:
        raise ValueError("Unexpected cast")
    reference=read("results.json")
    run("node","test.mjs")
    if len(reference)!=12 or read("results.json")!=reference:
        raise ValueError("An AR02 outcome changed")
    run("node","build.mjs")
    if args.browser:
        run(sys.executable,"browser.py")
    with (root/"Artesia-03.html").open("rb") as srcfile, args.output.open("xb") as dst:
        shutil.copyfileobj(srcfile,dst)
    print(args.output.resolve())
