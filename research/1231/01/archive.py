"""Verify the original comparison without executing its HTML or embedded pages."""
import base64, gzip, hashlib, json
from pathlib import Path

here = Path(__file__).resolve().parent
f = here.parents[1] / '1228f'
study = f / 'craft'
visits = json.loads((study/'results.json').read_text())
checks = json.loads((study/'verification.json').read_text())
def sha(data):
    return hashlib.sha256(data).hexdigest()

def restore(path):
    data = Path(path).read_bytes()
    assert sha(data) == 'e91ca719b468148bbfac589083159afa4d8c8e7594f33c93465049af9c3f8491'
    cases = json.JSONDecoder().raw_decode(data.decode().split('const cases=',1)[1])[0]
    slots = [[(7,1),(10,6)],[(1,4),(4,6)],[(21,2),(21,4)],[(21,4),(21,6)]]
    recipes = {}
    for row, ids in zip(cases, slots, strict=True):
        for stage, (slot,n) in zip(row['stages'], ids, strict=True):
            if slot in (7,10):
                record = checks['reopens'][str(slot)]
                image = record['frames']['open']
            else:
                record = visits[str(slot)]['calls'][n-1]
                image = record['image']
            recipe = gzip.decompress(base64.b64decode(stage['json']))
            assert sha(recipe) == record['recipe']
            assert sha(gzip.decompress(base64.b64decode(stage['html']))) == record['page']
            assert sha(base64.b64decode(stage['still'].split(',')[1])) == image
            recipes[slot,n] = json.loads(recipe)
    assert len(recipes) == 7
    return recipes

if __name__ == '__main__':
    import sys
    print(len(restore(sys.argv[1])), 'distinct page, recipe and frame triples verified')
