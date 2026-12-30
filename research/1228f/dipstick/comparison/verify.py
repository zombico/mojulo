"""Cross-check the recorded comparison against its source pilot and measured invariants."""
import json
from pathlib import Path


def load(name):
    return json.loads(Path(__file__).with_name(name).read_text(encoding="utf-8"))


study = load("observations.json")
pilot = json.loads((Path(__file__).parent.parent / "visits.json").read_text(encoding="utf-8"))
assert study["orientationSha256"] == pilot["orientationSha256"]
rows = {row["key"]: row for row in study["visits"]}
expected = {m + str(slot) for m in "acb" for slot in range(1, 10)}
assert set(rows) == expected | {"hA1", "hB1", "hC1", "rB6", "hB6"}
assert len(rows) == len(study["visits"])
for key, row in rows.items():
    model, slot = key[-2].lower(), row["slot"]
    assert row["model"] == study["protocol"]["models"][model]
    assert row["request"] == rows[f"a{slot}"]["request"]
    if "pilotSlot" in row:
        original = pilot["visits"][slot - 1]
        assert original["request"] == row["request"]
        assert original.get("sha256") == row.get("sha256")
        calls = original["calls"]
    else:
        calls = row["commands"]
    assert len(calls) == row["calls"] <= 6
    assert row["failed"] == [i for i, call in enumerate(calls, 1) if call["exit"]]
    if slot in (7, 8):
        assert not row["changed"] and row["calls"] == slot - 5
        continue
    assert row["pairedRecipe"] and row["changed"] == [row["ref"]]
    if slot == 1:
        play = row["playback"]
        assert not play["errors"] and play["entry"] == play["idle"] != play["move"]
        assert all(v["locked"] for v in row["entryInputs"].values())
    if slot in (2, 5):
        length = 100 if slot == 2 else 110
        assert row["closed"] and row["triangles"] == 28
        assert row["levels"] == [[0, 3, length - 3, length], [0, 3, 57, 60], [0, 3, 20]]
    if slot == 4:
        moves = row["translations"]
        step = 0.1 if model == "b" else 0.2
        assert len(moves) == 16 and all(v == [0, step, 0] for v in moves.values())
        route = row["approach"]
        x, y, z = route["end"]
        assert abs(x - route["goalX"]) < 0.25 and y >= -0.18 and abs(z - 1.7) < 1e-5
    if slot in (3, 6, 9):
        bars = row["rects"][-3:]
        labels = [t[0] for t in row["text"]]
        if key in ("b6", "rB6"):
            assert bars[1][0:3] == ["452", "183", "210"] and "5" in labels
            continue
        assert len({r[0] for r in bars}) == 1
        counts = [8, {3: 5, 6: 7, 9: 15}[slot], 12]
        unit = float(bars[0][2]) / 8
        for bar, value in zip(bars, counts):
            assert float(bar[2]) == value * unit and str(value) in labels
        if slot == 9:
            assert labels[1:6] == ["0", "4", "8", "12", "16"] and unit == 31.5

for group in ("a4 c4", "a5 b5 c5", "a6 c6 hB6", "b6 rB6", "a9 b9 c9"):
    assert len({rows[key]["sha256"] for key in group.split()}) == 1
assert rows["a5"]["request"] == rows["a8"]["request"]
print("Verified 27 matched visits and five follow-ups against the recorded evidence.")
