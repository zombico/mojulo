"""Read-only Bellwater replay. Run python -B probe.py."""
from pathlib import Path
import sys
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent / "source/docs/world-alpha4m"))
from test_store import sqlite3, init, apply, values, reference

db = sqlite3.connect(":memory:")
init(db)
for n in range(1, 13):
    r = apply(db, n)
    actual, (full, truth) = values(db), reference(n)
    assert actual == full
    if n in (7,8,10):
        print(n,r["active"],r["expired"],len(r["hits"]),len(r["misses"]),len(r["changes"]))
print("open",sum(v[2]=="?" for v in actual))
db.close()

