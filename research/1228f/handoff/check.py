"""Validate two separate F06F deliveries and an optional HTML-only intermediate."""
from hashlib import sha256
from pathlib import Path
import json
import sys
from zipfile import ZipFile

from courtyard import create, lamp_start


def check(folder, recipe, revised):
    record = json.loads(recipe.read_text())
    manifest = record["manifest"]
    assert record["ref"] == create["ref"] and record["format"] == "mojulo-recipe-v1"
    assert record["written_by"] == "4.0.0-rc.3.f06e.1"
    expected = json.loads(json.dumps(create["manifest"]))
    if revised:
        for part in expected["blocks"][lamp_start:]:
            part["at"][0] = round(part["at"][0] + 4.08, 4)
    assert manifest == expected
    assert json.loads((folder / "recipe.json").read_text()) == manifest
    archive = folder / "maple_court.zip"
    with ZipFile(archive) as bundle:
        assert bundle.testzip() is None
        assert set(bundle.namelist()) == {"world.html", "model.glb", "recipe.json", "README.md"}
        for name in bundle.namelist():
            assert bundle.read(name) == (folder / name).read_bytes()
    return {p.name: sha256(p.read_bytes()).hexdigest() for p in
            [recipe, archive, folder / "world.html", folder / "model.glb"]}


if __name__ == "__main__":
    root = Path(sys.argv[1])
    original = check(root / "v1", root / "before/maple_court.json", False)
    revised = check(root / "v2", root / "after/maple_court.json", True)
    assert all(original[k] != revised[k] for k in original)
    interim = root / "htmlonly"
    stale = None
    if interim.exists():
        assert (interim / "world.html").read_bytes() == (root / "v2/world.html").read_bytes()
        prior = interim / "maple_court.zip"
        stale = prior.exists() and sha256(prior.read_bytes()).hexdigest() == original[prior.name]
    print(json.dumps(dict(blocks=len(create["manifest"]["blocks"]), lampParts=len(
        create["manifest"]["blocks"]) - lamp_start, original=original, revised=revised,
        originalZipPresentAfterHtmlOnly=stale), indent=2))
