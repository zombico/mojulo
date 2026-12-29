from pathlib import Path
s=Path('paired.cpp').read_text().split('namespace Late {')[0]+ 'void finish(){'+Path('paired.cpp').read_text().split('void finish(){')[1].split('const int L=')[0]
s=s.replace('float shadeAt(', 'float shadeAt(float,float);\nfloat oldShade(').replace('float gap(', 'float gap(float,float);\nfloat oldGap(')
s=s.replace('void land(){','V lightGround(Ground,float,float,float);\nvoid land(){').replace('RGB color=rgb(mist(lit(g,x,y,z),d));','RGB color=relight?rgb(lightGround(g,x,y,z)):rgb(mist(lit(g,x,y,z),d));')
s=s.replace('void tree(P','V leafHue(V,float,float,float,float,float);\nvoid tree(P').replace('V c=mist(mix({10,36,34}', 'V c=relight?leafHue(crown,bx,by,u,ang,a.d):mist(mix({10,36,34}')
s=s.replace('float begin=view==0?-25:', 'float begin=view==0?-25:').replace('z*.00625f','z*(relight?.0031f:.00625f)')
Path('inherit.h').write_text('thread_local bool relight=false;\n'+s)
s=s.replace('if(size<14){ball', 'if(size<14){ball')
s=s.replace('ball(p,rad,rad*.64f,col,.55f*X);leafs++;','''if(relight && size>30){
 float rad2=rad*.77f;
 ball(p,rad2,rad2*.72f,col,.55f*X);
 for(int n=0;n<4;n++){
 float fx=(rnd(id+j,k_dummy+l+n,43)-.5f)*2.05f,fy=(rnd(id+n,l+j,17)-.5f)*1.74f;
 P q={p.x+rad*fx,p.y+rad*fy,p.d-.005f};
 ball(q,rad*.39f,rad*.27f,col*(.97f+.36f*fx-.29f*fy),.39f*fx);
 }}else ball(p,rad,rad*.64f,col,.55f*X);leafs++;'''.replace('k_dummy','71'))
Path('inherit.h').write_text('thread_local bool relight=false;\n'+s)
s=s.replace('V col=c*(1+(light-1)*strength)', 'if(relight)strength*=.76f;V col=c*(1+(light-1)*strength)').replace('col*(.97f+.36f*fx-.29f*fy)','col*(.94f+strength*(.29f*fx-.23f*fy))')
Path('inherit.h').write_text('thread_local bool relight=false;\n'+s)
