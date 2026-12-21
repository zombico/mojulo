"""Score discrete observations and assemble an offline review from local JPEGs."""
from pathlib import Path
import json,base64

here=Path(__file__).resolve().parent
def load(path):
    return json.loads(Path(path).read_text())

def score(forecast,truth):
    if len(truth)!=5 or set(forecast)!={'A','B','more'}:
        raise ValueError('expected two bridge sequences and a comparison')
    scores={}
    for key,letters in [('A','WHLCR-'),('B','WHLCR-'),('more','AB=')]:
        answers=forecast[key]
        if not isinstance(answers,list) or len(answers)!=5 or any(a not in list(letters) for a in answers):
            raise ValueError('invalid forecast')
        scores[key]=[guess==(row[key]['bridge'] if key!='more' else row['more'])
                     for guess,row in zip(answers,truth)]
    return scores

def main():
    desk=Path('desk')
    requests=load(desk/'requests.json')
    forecast=load(desk/'forecast.json')
    truth=load('truth.json')
    holdout=load(here/'holdout.json')
    scores=score(forecast,truth)
    if not 1<=len(requests)<=12:
        raise ValueError('invalid observation count')
    for p in requests:
        if p['A']['eye']!=p['B']['eye'] or p['A']['eye']==holdout['pos']:
            raise ValueError('unmatched pair or holdout eye used')
    totals={k:sum(p[m][k] for p in requests for m in 'AB') for k in ['calls','bytes','triangles']}
    summary=dict(pairs=len(requests),eyes=len({tuple(p['A']['eye']) for p in requests}),
                 totals=totals,scores=scores)
    print(summary)
    Path('summary.json').write_text(json.dumps(summary,indent=1)+'\n')
    def frame(prefix,mode,expected=None):
        data=Path(str(prefix)+mode+'.jpg').read_bytes()
        if expected is not None and len(data)!=expected:raise ValueError('JPEG receipt mismatch')
        return 'data:image/jpeg;base64,'+base64.b64encode(data).decode()
    photos=[{k:frame(desk/str(i),k,p[k]['bytes']) for k in 'AB'} for i,p in enumerate(requests,1)]
    checks=[{k:frame('check'+str(i),k) for k in 'AB'} for i in range(1,6)]
    data=dict(summary=summary,requests=requests,forecast=forecast,truth=truth,holdout=holdout,
              log=(desk/'log.md').read_text(),verdict=(desk/'verdict.md').read_text(),photos=photos,checks=checks)
    page=(here/'viewer.html').read_text().replace('/*DATA*/',json.dumps(data).replace('<','\\u003c'))
    Path('Field-Review.html').write_text(page)
if __name__=='__main__':main()
