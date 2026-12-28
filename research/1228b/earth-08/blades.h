void fronds(float cx,float cz,float D,float cs,float sn,float focal,float time){
 for(auto &g:blades){
 float x=g.x-cx,z=g.z-cz,h=g.y;
 float Z=D+cs*z-sn*h;
 if(Z<.25||fabsf(x)>Z*.525+.19||fabsf(z*sn+h*cs)>Z*.302+.21)continue;
 int steps=clamp(int((g.L+g.rise)*focal/Z*1.45),6,530);
 float ca=cosf(g.ang),sa=sinf(g.ang);
 float dx=.006*sinf(time*4+g.x*5+g.z*8);
 float lit=.7f+.34f*sat(.5f+.6f*ca);
 if(k==0||k==4)lit*=.52f+.56f*smooth(-.39,.13,fb(g.x+.2,g.z+.06,.6,k+84,4));
 for(int i=0;i<=steps;i++){
 float u=float(i)/steps,off=g.bend*u*(1-u);
 float a=x+ca*g.L*u-sa*off+dx*u*u,b=z+sa*g.L*u+ca*off,c=h+g.rise*u*(1.74f-1.12f*u);
 float d=D+cs*b-sn*c;
 if(d<.2f)continue;
 float scale=focal/d,X=W*.5f+a*scale,Y=H*.5f-(b*sn+c*cs)*scale;
 float R=max(.52f,g.width*scale*(1-u)*(.7f+u));
 if(X<-R||X>=W+R||Y<-R||Y>=H+R)continue;
 float vign=1-.14*(sq((X-480)/550.f)+sq((Y-270)/360.f));
 V color=g.col*(lit*vign*(.41+.81*u+.22*u*u));
 for(int l=max(0,int(Y-R));l<=min(H-1,int(Y+R));l++)for(int p=max(0,int(X-R));p<=min(W-1,int(X+R));p++){
 int id=l*W+p;
 if(depth[id]<d)continue;
 float rr=sq(X-p)+sq(Y-l);
 if(rr>R*R)continue;
 float grad=(X-p)/R;
 V rgb=color*(.93+.24*grad+.21*sat(1-abs(grad)*7));
 frame[id]={bytec(rgb.r),bytec(rgb.g),bytec(rgb.b)};depth[id]=d;
 }
 }
 }}
