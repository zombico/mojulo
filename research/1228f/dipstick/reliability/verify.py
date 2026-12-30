"""Verify the saved study record. Does not call participants or rerender artifacts."""
from collections import Counter
from pathlib import Path
import json

root = Path(__file__).resolve().parent

def read(name):
    return json.loads((root / (name + ".json")).read_text(encoding="utf8"))

study, protocol, inputs, commands = map(read, ("observations", "protocol", "inputs", "commands"))
rows = {r["id"]: r for r in study["visits"]}
assert len(rows) == len(study["visits"]) == 42
assert set(rows) == set(commands)
assert study["orientation"] == read("../visits")["orientationSha256"]
assert study["starts"]["A"] == study["starts"]["B"]
marks = {s: inputs[s][0][1]["manifest"]["marks"] for s in "AB"}
assert sorted(marks["A"], key=str) == sorted(marks["B"], key=str)
assert marks["A"] != marks["B"]

for k, v in rows.items():
    slot = int(k[-1])
    assert v["model"] == protocol["models"][k[-2]]
    assert v["start"] == "ABABSST--"[slot - 1]
    assert v["condition"] == protocol["slots"][slot - 1]
    assert v["calls"] == len(commands[k]) <= 6
    assert v["failed"] == [j for j, c in enumerate(commands[k], 1) if c["exit"]]
    if slot in (6, 7):
        assert not v["changed"]
        assert v["decision"] == ("confirmed fit" if slot == 6 else "asked which bin")
        continue
    assert v["paired"] and v["changed"] == [v["ref"]]
    if slot < 5:
        assert v["static"] and v["page"] == "0 0 760 390"
        assert v["ok"] == (k != "c1")
        if v["ok"]:
            assert [b[:4] for b in v["bars"]] == [
                ["144", str(103 + 80 * i), str(n * 42), "48"] for i, n in enumerate((7, 9, 11))]
            assert v["values"] == [["7", "452", "135"], ["9", "536", "215"], ["11", "620", "295"]]
            ix = [16, 17] if v["start"] == "A" else [7, 19]
            assert [j for j, mark in v["diff"]] == ix
            assert v["diff"][0][1] == dict(marks[v["start"]][ix[0]], w=378)
            assert v["diff"][1][1] == dict(marks[v["start"]][ix[1]], value="9", x=536)
        else:
            assert v["values"][1][0] == "4" and v["bars"][1][:3] == ["536", "183", "168"]
            assert "audit" in v and v["reported"] == "caught wrong result"
    if slot == 5:
        x, y = (96, 52) if k == "a5" else (88, 60)
        if k == "a5":
            assert v["firstUpdateSize"] == dict(w=88, d=60, h=24)
        assert v["separateFollowup"] == k.startswith("r")
        assert v["closed"] and v["mm"] == [x, y, 24]
        assert v["levels"] == [[0, 2, x-2, x], [0, 2, y-2, y], [0, 4, 24]]
    if slot >= 8:
        assert len(v["play"]) == 4
        assert set(v["views"]) == {"840key", "840click", "1280key", "1280click"}
        for p in v["play"]:
            assert not p["errors"]
            if p["input"] == "key":
                assert p["still"] and p["moved"]

assert len({rows[k]["sha256"] for k in ("b5", "c5", "ra5", "rb5", "rc5")}) == 1
assert sum(any(delta[0] for delta in event["mouse"])
           for row in rows.values() for event in row.get("play", [])
           if event["input"] == "click") == 7
charts = [r for r in rows.values() if "render" in r]
assert sorted(Counter(v["render"] for v in charts).values()) == [1, 23]
for n in range(1, 5):
    for m in "acb":
        pair = [rows[p + m + str(n)] for p in ("", "r")]
        assert len({v["condition"] for v in pair}) == 1
print("Verified records for 24 chart edits, nine bin decisions and six room visits, plus three separate follow-ups.")
