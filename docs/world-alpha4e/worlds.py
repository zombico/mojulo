"""Build six independent variants from a 4B output directory."""
import json,shutil,subprocess,sys,os
from pathlib import Path
import numpy as np
src=Path(__file__).resolve().parent
old=src.parent/'world-alpha3e1'
paint=src.parent/'world-alpha4b'
tags=json.loads(Path('tags.json').read_text())
def geometry(name,folder):
    tri=np.fromfile('geometry.bin','f').reshape(-1,3,3)
    face=np.fromfile('faces.bin','f').reshape(-1,2)
    if name=='cliff':
        x,y,z=tri.transpose(2,0,1)
        x+=(face[:,0]==tags.index('lip'))[:,None]*1.25*np.exp(-((z-3)/2)**2-((y-6)/3)**2)
    else:
        # An irregular foreground outcrop between the two overlooks and tower.
        def point(i,j):
            a=i*np.pi/10
            r=(1+.055*np.cos(5*a+j*.5))*[1,.97,.89,.7,.42,0][j]
            return [14+5*r*np.cos(a),[-6,4,8,11,13,14][j],-7.5+4.8*r*np.sin(a)]
        rock=[]
        for i in range(20):
            for j in range(5):
                a,b,c,d=point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j)
                rock.append([a,b,c])
                if j<4: rock.append([a,c,d])
        tri=np.concatenate([tri,np.array(rock,'f')])
        face=np.concatenate([face,np.tile(np.array([tags.index('karst'),.94],'f'),(len(rock),1))])
    tri.tofile(folder/'geometry.bin')
    face.tofile(folder/'faces.bin')
    for exe,path in [('node',old/'raster.mjs'),(sys.executable,old/'render.py'),
                     (sys.executable,paint/'observe.py'),('node',paint/'texture.mjs')]:
        subprocess.run([exe,path],cwd=folder,check=True,env={**os.environ,'OPENBLAS_NUM_THREADS':'1'})

def build(name):
    folder=Path('changes')/name
    folder.mkdir(parents=True,exist_ok=True)
    shutil.copy('tags.json',folder)
    if name in ('tower','cliff'):
        geometry(name,folder)
        return
    for view in ('cut','market','span'):
        def load(kind,dtype):
            return np.fromfile(view+'.'+kind,dtype).reshape(540,960,-1)
        base=load('base','uint8')
        owner=load('owner','uint8')[:,:,0]
        tex=load('conditioned','<f')
        if name=='cloth':
            mask=owner==tags.index('middle')
            base[mask]=np.clip(base[mask]*[.32,.82,1.55]+[0,0,45],0,255)
        elif name=='water':
            mask=owner==tags.index('river')
            base[mask]=np.clip(base[mask].astype(int)+48,0,255)
        elif name=='provider':
            # Same provider label and filenames. Different material gains.
            mask=np.isin(owner,[tags.index(t) for t in ('south','middle','north')])
            tex[mask]=np.clip(1+3*(tex[mask]-1),.1,3)
        else: assert name=='dread'
        for kind,data in [('base',base),('owner',owner),('conditioned',tex)]:
            data.tofile(folder/(view+'.'+kind))
if __name__=='__main__':
    for name in ['cloth','water','provider','dread','tower','cliff']:
        print(name,flush=True)
        build(name)
