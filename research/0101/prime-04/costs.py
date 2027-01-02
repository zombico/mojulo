"""Observe the declared charges in paint.js. Never change an artist's request."""
import math

def cost(spec):
    w,h=spec.get('w',640),spec.get('h',360)
    total=0
    first=None
    marks=0
    for layer in spec.get('layers',[]):
        for i,m in enumerate(layer['marks']):
            marks+=1
            path=m['points']
            length=sum(math.dist(p,q) for p,q in zip(path,path[1:]))
            tool=m.get('tool','brush')
            width=m.get('width',6)
            if tool=='fill':total+=w*h+len(path)*h
            elif tool=='ink':total+=w*h+length*48
            elif tool=='brush':total+=(length+1)*(width+2)*5
            elif tool=='dots':total+=(length/m.get('spacing',8)+1)*(width+2)**2*4
            if first is None and total>64000000:
                first=dict(layer=layer['id'],mark=i+1)
    return dict(estimate=round(total),limit=64000000,firstOver=first,marks=marks,
                layers=len(spec.get('layers',[])),size=[w,h])

def translate(spec):
    # Seat 82 supplied exactly these two alternative field names.
    if 'parts' not in spec:return spec
    return {**{k:v for k,v in spec.items() if k!='parts'},
            'layers':[{'id':l['id'],'marks':l['strokes']} for l in spec['parts']]}
