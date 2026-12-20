from pathlib import Path
import base64,gzip,json
def load(k):return json.load(gzip.open(f'records/{k}.json.gz'))['rows']
def image(k):return 'data:image/png;base64,'+base64.b64encode(Path('replay/Clay-'+k+'.png').read_bytes()).decode()
pics={m+j:image(m+j) for m in ['dry','near','far'] for j in '02'}
pics.update({'loss'+k: 'data:image/png;base64,'+base64.b64encode(Path('replay/loss-'+k+'.png').read_bytes()).decode() for k in ['near0','near2','far0','far2']})
r=load('near');s=load('far')
def compact(x,y):
 i,kind,j=x[:3]
 return [['wall','shelf','face'].index(kind),j,*[round(v,3) for v in x[6:9]],round(x[14],3),round(x[15],3),*[v for a in [x,y] for v in [round(a[17],4),a[21] or 0,round(a[25]*1000,4)]]]
data=[compact(x,y) for x,y in zip(r,s)]
t=Path('study.template').read_text().replace('PICTURES',json.dumps(pics)).replace('FIELD_DATA',json.dumps(data,separators=(',',':'))).replace('REPORT_DATA',Path('records/summary.json').read_text())
Path('Gorge-Study.html').write_text(t)
