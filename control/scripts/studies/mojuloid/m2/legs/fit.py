"""Check local mating parts and export the full lower assembly. Run from m2/."""
from lower import *
def step(name):
    return cq.importers.importStep(str(out/(name+'.step'))).val()
def build():
    assembly=cq.Assembly(name="Mojuloid_lower")
    assembly.add(carrier(),name='carrier',color=cq.Color('teal'))
    drive=cyl(60,39,0,0,-14).fuse(cyl(47,13.2,0,0,-27.2),cyl(27,.5,0,0,25))
    for k,label in [(1,'L'),(-1,'R')]:
        assembly.add(yoke(k),name='yoke'+label,color=cq.Color('orange'))
        for j in ['roll','hip','knee','ankle','toe']:
            g=place(drive,j,k) if j=='roll' else put(drive,j,k)
            assembly.add(g,name=j+label+'_proxy',color=cq.Color(.12,.18,.21))
        for p,color in zip(['thigh','shin','bridge','foot','sole'],['gray','teal','orange','gray','black']):
            assembly.add(step(p+label),name=p+label,color=cq.Color(color))
        for i,(x,y,_) in enumerate(sensors(k)):
            assembly.add(cyl(6.35,3.91,x,y,F+5.79),name=f"cell{label}{i}_proxy",color=cq.Color("orange"))
            assembly.add(cyl(8,1,x,y,F+4.79),name=f"disc{label}{i}",color=cq.Color("gray"))
    path=out/'M2-Legs.step'
    assembly.export(str(path))
    assert len(cq.importers.importStep(str(path)).val().Solids())==39

def verify(path):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=spec['sha256']:raise ValueError("Check vendor revision")
    motor=cq.importers.importStep(str(path)).val()
    report={}
    for k,label in [(1,'L'),(-1,'R')]:
        links={p:step(p+label) for p in ['thigh','shin','bridge','foot','sole']}
        for j in ['hip','knee','ankle','toe']:
            bodies=put(motor,j,k).Solids()
            for p,v in links.items():
                # Non-adjacent parts outside axial reach have no possible static contact.
                if (j=='hip' and p!='thigh') or (j=='knee' and p not in ('thigh','shin')) or (j in ('ankle','toe') and p=='thigh'):continue
                value=overlap(v,bodies)
                report[j+label+'-'+p]=round(value,6)
                print(j+label,p,value,flush=True)
    (out/'static.json').write_text(json.dumps(report,indent=2)+'\n')
    assert max(report.values())<.001
if __name__=='__main__':
    build()
    if len(sys.argv)>1:verify(Path(sys.argv[1]))
