"""Post-visit artifact checks. No visitor sees these inspections."""
from pathlib import Path
import hashlib,json,sys,struct,xml.etree.ElementTree as ET
import numpy as np
from PIL import Image
def load(path):return json.loads(path.read_text())
def one(d,s):
    path,=d.glob(s)
    return path
def inspect(root):
    out={}
    winter=root/'2/art/journey_d6b8242678a7ad616fcf46e0/game.html'
    out['winter']=hashlib.sha256(winter.read_bytes()).hexdigest()
    assert out['winter']=='52dd6e8ee17f9d7e53aa5f4776f785565ff39b41b8b7f807bf2ff720b8d45cf7'
    def painting(reply):
        path=Path(json.JSONDecoder().raw_decode(reply.read_text().split('"path": ',1)[1])[0]).parent
        recipe=load(path/'recipe.json')['rehearse']['painting']
        light,=[p for p in load(path/'placement.json')['parts'] if p['id']=='light']
        layer,=[p for p in recipe['layers'] if p['id']=='light']
        layer.pop('offset',None)
        return recipe,light,np.asarray(Image.open(path/'painting.png').convert('RGBA'))
    a,left,img=painting(root/'3/reply3.txt')
    b,right,other=painting(root/'3/reply4.txt')
    assert a==b and left['at'][0]<right['at'][0]
    changes=(img!=other).any(axis=-1)
    count=int(changes.sum())
    assert count>0
    for light in (left,right):
        x,y=light['at']
        region=changes[y:y+light['mh'],x:x+light['mw']]
        assert region.any()
        region[:]=False
    assert not changes.any()
    out['painting']={'dimensions':[a['w'],a['h']],'editedPixels':count,'outsideCrops':int(changes.sum()),'positions':[left['at'],right['at']]}
    model=one(root/'4/art','*/model.glb')
    data=model.read_bytes()
    assert struct.unpack_from('<4sII',data)==(b'glTF',2,len(data))
    scene=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]])
    recipe=(model.parent/'recipe.json').read_text().lower()
    assert all(c in recipe for c in ['fox','storybook','b9572c','fff0cf'])
    assert scene['meshes'] and not scene.get('animations')
    out['fox']={'glbBytes':len(data),'meshes':len(scene['meshes']),'paletteInSource':True}
    if list((root/'5/art').glob('*/*.html')):
        s=one(root/'5/art','*/*.html').read_text()
        assert 'Predict' in s and 'id="compare"' in s and '"id":"pendulum"' in s
        assert 'src="http' not in s
        out['lesson']={'bytes':len(s.encode()),'compare':True,'prediction':True}
    if list((root/'6/art').glob('*/*.svg')):
        svg=one(root/'6/art','*/*.svg')
        source=load(svg.parent/'recipe.json')
        names={row['id']:row['label'] for row in source['stations']}
        links=sorted([names[edge['from']],names[edge['to']]] for edge in source['edges'])
        assert links==[['Inspect','Repair'],['Inspect','Replace'],['Repair','Test'],['Replace','Test']]
        labels=' '.join(ET.parse(svg).getroot().itertext())
        assert all(label in labels for label in names.values())
        out['diagram']={'links':links,'bytes':svg.stat().st_size}
    return out
if __name__=='__main__':
    checks=[inspect(Path(p)) for p in sys.argv[1:]]
    print(json.dumps(checks,indent=2))
