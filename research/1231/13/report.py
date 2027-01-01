"""Embed the unedited observations. Run after verify.mjs."""
from pathlib import Path
import json,base64,sys
trail,bench,out=map(Path,sys.argv[1:4])
root=Path(__file__).parent
results=Path(sys.argv[4]) if len(sys.argv)>4 else root/'results.json'
data=json.loads(results.read_text())
images={}
for name in data['images']:
    images[name]=(bench/(name+'.png')).read_bytes()
for r in data['rows']:
    for side in ('before','after','mask'):
        name=f"{r['edit']}-{r['name']}-{side}"
        images[name]=(trail/(name+'.png')).read_bytes()
unique={}
index={}
for k,raw in images.items():
    if raw not in unique:unique[raw]=len(unique)
    index[k]=unique[raw]
payload=dict(data=data,index=index,png=[base64.b64encode(b).decode() for b in unique])
out.write_text((root/'viewer.html').read_text().replace('/*observations*/',json.dumps(payload,separators=(',',':')).replace('<',r'\u003c')))
