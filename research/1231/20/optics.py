"""Compare aligned rendered pixels. A bright amber region is a proxy for the flame only."""
import numpy as np
from PIL import Image
def pixels(f):
    return np.asarray(Image.open(f).convert('RGB'),dtype=np.int16)
def light(a):
    red,green,blue=a.transpose(2,0,1)
    y,x=np.where((red>=225)&(green>=100)&(red-blue>=60))
    return dict(pixels=len(x),centre=[round(float(x.mean()),1),round(float(y.mean()),1)] if len(x) else None)
def compare(ap,bp):
    a,b=pixels(ap),pixels(bp)
    assert a.shape==b.shape
    d=np.abs(a-b).max(axis=2)
    return dict(width=d.shape[1],height=d.shape[0],changed=int(np.count_nonzero(d)),
                over12=int(np.count_nonzero(d>12)),peak=int(d.max()),before=light(a),after=light(b))
