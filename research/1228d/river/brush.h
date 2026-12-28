void paint(int id,float z,V c,float opacity=1){
 if(unsigned(id)>=W*H||depth[id]<z)return;
 depth[id]=z;
 screen[id]=rgb(opacity>=.998f?c:mix(v(screen[id]),c,opacity));}
void ball(P p,float rx,float ry,V c,float tilt=0,bool drop=false){
 if(p.x+rx<0||p.x-rx>=W||p.y+ry+rx<0||p.y-ry-rx>=H)return;
 rx=max(.58f,rx);ry=max(.58f,ry);
 for(int j=max(0,int(p.y-ry-abs(tilt)*rx));j<=min(H-1,int(p.y+ry+abs(tilt)*rx));j++)
 for(int i=max(0,int(p.x-rx));i<=min(W-1,int(p.x+rx));i++){
 float x=(i-p.x)/rx,y=(j-p.y-tilt*(i-p.x))/ry,f=x*x+y*y;
 if(f>1)continue;
 float h=sqrtf(1-f);
 if(depth[j*W+i]<p.d-.6f*rx*h/sc)continue;
 V col=c*(.78f+.29f*h-.22f*x-.23f*y);
 if(drop){
 float shine=expf(-34*(sq(x+.34f)+sq(y+.46f)))+.6*expf(-46*(sq(x-.32f)+sq(y-.61f)));
 col=mix(c*.59f,V{189,227,235},sat(.14f+.6f*sq(f)+.34*y)) + V{250,246,211}*shine;
 if(rx<2.5)col={192,217,142};}
 paint(j*W+i,p.d-.6f*rx*h/sc,col,sat((1-f)*rx+.26f));
 }}
void blade(P a,P b,float w,float q,V col,float seed=0){
 float dx=b.x-a.x,dy=b.y-a.y;
 bool vert=abs(dy)>abs(dx);
 if(!vert){swap(a.x,a.y);swap(b.x,b.y);swap(dx,dy);}
 if(dy<0){swap(a,b);swap(q,w);dx=-dx;dy=-dy;}
 if(dy<.001)return;
 int ymax=vert?H:W,xmax=vert?W:H;
 for(int j=max(0,int(ceilf(a.y)));j<=min(ymax-1,int(b.y));j++){
 float u=(j-a.y)/dy,r=w+(q-w)*u,x=a.x+u*dx,d=a.d+(b.d-a.d)*u;
 float rr=max(.61f,r);
 for(int i=max(0,int(x-rr));i<=min(xmax-1,int(x+rr));i++){
 if(depth[vert?j*W+i:i*W+j]<d)continue;
 float s=(i-x)/rr;
 if(abs(s)>1)continue;
 float g=.97+.18*s;
 if(r>2&&quality==2)g+=.22*expf(-sq(s*16))+.17*powf(abs(s),6);
 if(r>8&&quality==2)g+=.062*sinf(s*53+seed)+.025*sinf(s*170-seed)+.042f*(rnd(i,j)-.5f);
 paint(vert?j*W+i:i*W+j,d,col*g,sat((rr-abs(i-x)+.32f)*min(1.f,r*1.86f)));
 }}}
