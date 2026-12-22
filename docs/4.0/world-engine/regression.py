"""Regenerate rays for the 480 Shrine 39–41 decisions. Reference data never enters runtime."""
from pathlib import Path
import json,tempfile
from collections import Counter
import runtime as rt
import bellwater as bw

def main():
    rows=json.loads((bw.ROOT/'tests/reference.json').read_text())
    queries=[r[0] for r in rows[::3]]
    measurements=bw.geometry(dict(weather=queries))
    assert len(measurements)==len(queries)
    count=Counter()
    with tempfile.TemporaryDirectory()as folder:
        db=rt.connect(Path(folder)/'regression.db')
        for i,(w,g,status,checks,code,rays,proof) in enumerate(rows):
            assert w==queries[i//3]
            actual=bw.search(db,w,g,64,*bw.instruments(measurements[i//3]))
            assert [actual['status'],actual['checks'],actual.get('code'),actual.get('rays'),actual.get('proof')]==[status,checks,code,rays,proof],(i,actual,rows[i])
            count[status]+=1
        db.close()
    print('Search replay',len(rows),dict(count))
if __name__=='__main__':main()
