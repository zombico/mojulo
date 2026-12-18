"""M2 torso. Run from m2. All positions in mm in the level pelvis frame."""
import json,sys,itertools
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from pelvis import box,cyl,carrier,cq,B
out=Path('out/torso')
out.mkdir(exist_ok=True,parents=True)
# Installed bounding boxes, not manufacturer CAD.
parts={
 'pack':([-55,0,321.5],[65,80,309],2.35,'LiTech LP13S2P20A20AL003','https://litechpower.com/product/li-ion-48v-10ah-13s2p-battery-pack-lp13s2p20a20al003/'),
 'compute':([54,0,384],[66,130,125],1.1,'Seeed reComputer Robotics J4012 GMSL','https://files.seeedstudio.com/Bazaar/product_pdf/100026552.pdf'),
 'supply':([39,0,262],[36,161,68],.563,'MEAN WELL RSD-100C-24','https://www.meanwell.com/Upload/PDF/RSD-100/RSD-100-spec.pdf'),
 'pdu':([48,0,160],[54,186,86],.65,'Custom distribution allowance',None),
 **{'fan'+k:([53,y,475],[40,40,12],.015,'Noctua NF-A4x10 24V PWM','https://www.noctua.at/en/products/nf-a4x10-24v-pwm/specifications') for k,y in [('L',31),('R',-31)]}}
def build():
    # Connected frame is a weldment envelope. Six through-clearances along X.
    back=B-6
    holes=[cq.Solid.makeCylinder(3.3,24,(back-12,y,z),(1,0,0)) for y in (-27,27) for z in (-36,0,36)]
    adapter=carrier().cut(*holes)
    frame=box(back-4,0,30,8,80,140).cut(*holes)
    frame=frame.fuse(box((back-8+90)/2,0,103.5,90-back+8,210,7),
                     box(18,0,291,6,210,368))
    for y in (-47,47):
        rail=box(-38,y,277,106,4,340)
        for z in (165,277,389):
            rail=rail.cut(box(-44,y,z,70,10,86))
        frame=frame.fuse(rail)
    for y in (-97,97):
        frame=frame.fuse(box(54,y,467,66,6,4))
    lid=box(54,0,467,66,188,4)
    for y in (-31,31):
        lid=lid.cut(cyl(18,10,53,y,462))
    frame=frame.fuse(lid).clean()
    spacer=box(-55,0,137,65,80,60).cut(box(-55,0,137,61,90,56))
    shapes={"riser":spacer,'adapter':adapter,'frame':frame,**{k:box(*v[0],*v[1]) for k,v in parts.items()}}
    sweep=box(-173.75,0,321.5,302.5,80,309)
    for (a,s),(b,t) in itertools.combinations({**shapes,'withdraw':sweep}.items(),2):
        if (a,b)==('pack','withdraw'):continue
        assert s.intersect(t).Volume()<1e-5,(a,b)
    lower=cq.importers.importStep('out/legs/M2-Legs.step').val().Solids()
    assert len(lower)>=21
    for k,s in {**shapes,'withdraw':sweep}.items():
        if k=='adapter':continue  # replaces the unmodified carrier
        for t in lower:
            if t.BoundingBox().zmax>=s.BoundingBox().zmin:
                assert s.intersect(t).Volume()<1e-5,k
    print('Neutral lower assembly checked',len(lower))
    ass=cq.Assembly(name='M2')
    for k,s in shapes.items():
        assert s.isValid() and len(s.Solids())==1,k
        ass.add(s,name=k,color=cq.Color(*((.87,.32,.09) if k=='pack' else (.32,.4,.45) if k in parts else (.7,.75,.79))))
        if k not in parts:cq.exporters.export(s,str(out/(k+'.stl')))
    ass.export(str(out/'M2-Torso.step'))
    items={k:dict(xyz=p,mm=d,kg=w,model=n,url=u) for k,(p,d,w,n,u) in parts.items()}
    b=frame.BoundingBox()
    items['frame']=dict(xyz=frame.Center().toTuple(),mm=[b.xlen,b.ylen,b.zlen],kg=frame.Volume()*2.7e-6)
    items['reserve']=dict(xyz=[0,0,270],mm=[180,240,360],kg=1.3,model='Riser, harness, covers, restraints and mounting hardware allowance')
    (out/'parts.json').write_text(json.dumps(items,indent=2))
    print(items['frame'],sum(v['kg'] for v in items.values()))
if __name__=='__main__':build()
