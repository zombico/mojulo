"""Produce isolated test packages from the two original F06B plugin ZIPs."""
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys
from zipfile import ZipFile

OLD = "4.0.0-rc.3.f06b.1"
NEW = "4.0.0-rc.3.f06e.1"
PREVIOUS_KIT = "276f8612f40afc4b1862ff2bf74d2c2627f1605686c32ef7cf045ec7e6d1f295"
KIT = "82d96301acbc1b1217b1f8d9f50209f703c5eb7a6a2c059614cfdd348be8a589"
INPUTS = {
    "Work": "ffd508913c846d052860eaebe067d3689173993cba5a9173240effeed051feca",
    "Claude": "304ceffe445690f52bbd32ed5c9688a84f3a32a6fccf5a3a39bb145e843dfb95",
}


def repack(source, output):
    assert sha256((output / f"Mojulo-{NEW}.zip").read_bytes()).hexdigest() == KIT
    for name, expected in INPUTS.items():
        archive = source / f"Mojulo-{name}-{OLD}.zip"
        target = output / f"Mojulo-{name}-{NEW}.zip"
        assert sha256(archive.read_bytes()).hexdigest() == expected
        with ZipFile(archive) as src, ZipFile(target, "x") as dest:
            for info in src.infolist():
                data = src.read(info)
                if info.filename.endswith((".json", ".sh", ".md")):
                    text = data.decode().replace(OLD, NEW).replace(PREVIOUS_KIT, KIT)
                    text = text.replace("F06B", "F06E").replace(
                        "5551997ba1e06695fc2b4670eaec024ed29cc924/research/1228f/last-mile",
                        "1228f-consolidated/research/1228f/packaged")
                    if info.filename.endswith(".json"):
                        json.loads(text)
                    if info.filename.endswith(".sh"):
                        subprocess.run(["bash", "-n"], input=text, text=True, check=True)
                    data = text.encode()
                dest.writestr(info, data)
        with ZipFile(target) as z:
            assert z.testzip() is None
            if name == "Work":
                manifest = json.loads(z.read("plugin.json"))
                assert KIT.encode() in z.read("skills/mojulo/scripts/candidate.sh")
            else:
                listing = json.loads(z.read(".claude-plugin/marketplace.json"))["plugins"][0]
                directory = Path(listing["source"]) / ".claude-plugin"
                manifest = json.loads(z.read((directory / "plugin.json").as_posix()))
                assert manifest["name"] == listing["name"]
            assert manifest["version"] == NEW
        print(sha256(target.read_bytes()).hexdigest(), target.name)


if __name__ == "__main__":
    repack(Path(sys.argv[1]), Path(sys.argv[2]))
