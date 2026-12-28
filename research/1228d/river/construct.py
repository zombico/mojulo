from pathlib import Path as P
import subprocess as sp
a=P('a.cpp').read_text().split('int main(')[0]
t=P('temporal.h').read_text().replace('static Pose lastPose;', 'Pose lastPose;').replace('static RGB history','RGB history').replace('static float oldD','float oldD').replace('thread_local float jit;','')
t=t.replace('Pose lastPose;', 'thread_local float jit;\nstruct Memory{Pose lastPose;')+'};\n'
a=a.replace('#include "temporal.h"',t)
idx=a.index('void scatterNew(')
args='a,x,y,g.h,id,r,(kind==1?.35:.2)*fade,g'
a=a[:idx]+'''
thread_local int trial;
thread_local int seenN,upN,sz[4],picked[4];
namespace A{
#include "amber/flora.h"
}
namespace B{
#include "beech/flora.h"
}
namespace C{
#include "cedar/flora.h"
}
void plant(P a,float x,float y,float z,int id,float r,float h,Ground g){
 seenN++;
 float size=h*r;
 int j=(size>=32)+(size>=96)+(size>=220);sz[j]++;
 bool more=false;
 if(trial>=2){
   if(trial==2||trial==5)more=trial==5||A::choose(a,x,y,z,id,r,h,g);
   if(trial==3||trial==6)more=trial==6||B::choose(a,x,y,z,id,r,h,g);
   if(trial==4||trial==7)more=trial==7||C::choose(a,x,y,z,id,r,h,g);
 }
 if(!more){tuft(a,x,y,z,id,r,h,g);return;}
 upN++;picked[j]++;
 if(trial==2||trial==5)A::enrich(a,x,y,z,id,r,h,g);
 else if(trial==3||trial==6)B::enrich(a,x,y,z,id,r,h,g);
 else C::enrich(a,x,y,z,id,r,h,g);
}
'''+a[idx:].replace('tuft('+args+')','plant('+args+')')
assert 'plant('+args+')' in a
src=a[a.index('void tree('):a.index('thread_local int trial;')]+P('a.cpp').read_text().split('void scatterNew(')[1].split('void inherit(')[0].join(['void scatterNew(',''])
src=src.replace('tuft('+args+')','seenN++;tuft('+args+')')
a+='\nnamespace Late {\n#include "late.h"\n'+src+'\n}\n'
a=a.replace('namespace Late {','namespace Late {').replace('void inherit(int n,float t){','void inherit(int n,float t){')
a+='\nvoid finish(){\n'+a.split('if(n==3)scatterNew(6,.009,1.6);}',1)[1].split('namespace Late')[0]
import re
u,v=a.split("namespace Late {")
v,w=v.split("void finish()")
v=v.replace('#include "late.h"',P('late.h').read_text())
for word in ['paint','ball','blade','tuft','tree','stone']:
 v=re.sub(r'\b'+word+r'\(',word+'Late(',v)
a=u+"namespace Late {"+v+'void finish()'+w
a+=P('test.inc').read_text()
P('paired.cpp').write_text(a)
sp.run('g++ -std=c++17 -O3 -march=native -fopenmp -fno-math-errno paired.cpp -o paired'.split(),check=True)
