namespace craft {
constexpr V X(1,0,0),Y(0,1,0),Z(0,0,1);
constexpr float pi=3.14159265f;
enum {Coal=151,Gold,Teak,Post,Yellow,Stone,Marble,Green,Dark,BlueGlass,Jade,Flare,Label,Text,Red,Oakwood,Granite,Zinc,Tile,Oxide};
bool building,street;
void line(V a,V b,float rad,int mat,int n=8){
 V d=norm(b-a),x=norm(cross(d,abs(d.z)>.9?Y:Z)),y=cross(d,x);
 V p=x*rad;
 for(int j=1;j<=n;j++){float t=j*(2*pi/n);V q=(x*cosf(t)+y*sinf(t))*rad;
 quad(a+p,b+p,b+q,a+q,mat);p=q;}}
template<class F> void sweep(F point,int segments,float r,int mat,int sides=6){
 V d=norm(point(1.f/segments)-point(0)),u=norm(cross(d,abs(d.z)>.91?Y:Z));
 V prev[24];
 for(int i=0;i<=segments;i++){
 float t=float(i)/segments;V p=point(t),f=norm(point(min(1.f,t+.002f))-point(max(0.f,t-.002f)));
 V v=norm(cross(f,u));u=cross(v,f);V here[24];
 for(int j=0;j<sides;j++){float a=2*pi*j/sides;here[j]=p+(u*cosf(a)+v*sinf(a))*r;}
 for(int j=0;j<sides&&i;j++){int k=(j+1)%sides;quad(prev[j],prev[k],here[k],here[j],mat);}
 copy(here,here+sides,prev);
 }}
void turn(V o,V axis,initializer_list<pair<float,float>> profile,int m,int n=24){
 V x=norm(cross(axis,abs(axis.z)<.96?Z:Y)),y=cross(axis,x);
 auto ring=[&](float r,float h,int i){float t=i*(2*pi/n);return o+axis*h+(x*cosf(t)+y*sinf(t))*r;};
 float a=0,b=0;bool first=true;
 for(auto [z,r]:profile){if(!first)for(int i=0;i<n;i++)quad(ring(b,a,i),ring(b,a,i+1),ring(r,z,i+1),ring(r,z,i),m);
 a=z;b=r;first=false;}}
void disk(V o,V d,float r,float h,int mat,int n=12){
 turn(o,d,{{0,r},{h,r},{h,.0001f}},mat,n);}
void inset(V o,float w,float h,float gap,float depth,int m){
 for(float k:{-1.f,1.f}){
 V a=o+X*((w-gap)*k*.5f),b=o+Z*((h-gap)*k*.5f);
 box(a-V(gap/2,depth,h/2),a+V(gap/2,0,h/2),m);
 box(b-V(w/2,depth,gap/2),b+V(w/2,0,gap/2),m);}}
void loop(V a,V u,V v,float r,int m,int count=14){
 sweep([=](float t){return a+u*cosf(2*pi*t)+v*sinf(2*pi*t);},count,r,m,5);}
void panel(V o,float w,float h,float d,int mat){box(o-V(w*.5f,d,h*.5f),o+V(w*.5f,0,h*.5f),mat);}
void window(float x){
 // Existing glazing remains the back plane. Build a stone reveal in front of it.
 V o(x,27.282,5.26);
 for(int e:{-1,1}){
 V p=o+X*(.557f*e);
 for(int j=0;j<5;j++)box(p+V(-.079,-.067,-1.26f+j*.252f),p+V(.079,.175,-1.012f+j*.252f),j%2?Stone:Marble);
 line(p+V(-e*.065f,-.079,-1.24),p+V(-e*.065f,-.079,0),.016,Marble);
 panel(p+V(0,.13,-.01),.225,.068,.251,Stone);
 panel(p+V(0,.11,-.068),.197,.056,.207,Marble);
 }
 // Radial cut blocks have a common centre, a deeper crown and visible joints.
 auto arch=[&](float r,float f,float depth){return o+V(r*cosf(f),depth,r*sinf(f));};
 for(int i=0;i<15;i++){
 float t=pi*(i+.014)/15,u=pi*(i+.986)/15;
 float R=(i==7?.717f:.633f),front=(i==7?-.158f:-.083f);
 int m=i%3==1?Stone:Marble;
 V a=arch(.475,t,front),b=arch(.475,u,front),c=arch(R,u,front),d=arch(R,t,front);
 quad(a,b,c,d,m);quad(a,b,arch(.475,u,.153),arch(.475,t,.153),Stone);
 quad(d,c,arch(R,u,.152),arch(R,t,.152),Stone);
 quad(a,d,arch(R,t,.152),arch(.475,t,.152),m);quad(b,c,arch(R,u,.152),arch(.475,u,.152),m);
 V h=o+Y*.116f;
 quad(arch(.465,t,.115),arch(.465,u,.115),arch(.008,u,.115),arch(.008,t,.115),BlueGlass);
 }
 for(float r:{.156f,.466f,.65f})sweep([&](float t){return arch(r,pi*t,r>.6?-.086f:.096f);},22,r>.6?.022:.013,r>.6?Marble:Gold,5);
 for(int i=1;i<=6;i++)line(arch(.15,pi*i/7,.091),arch(.464,pi*i/7,.091),.009,Gold,5);
 panel(o+Y*.13,1,.061,.059,Green);
 for(int i:{-1,1})line(o+V(.238f*i,.113,-1.24),o+V(.238f*i,.113,0),.012,Green,5);
 for(float z:{-.35f,-.75f})panel(o+V(0,.11,z),.958,.024,.019,Green);
 line(o+V(0,.103,-1.24),o+Y*.103,.024,Green);
 V deck={x,26.844,4.01};
 panel(deck+V(0,.406,-.078),1.52,.115,.521,Stone);
 panel(deck+V(0,.406,-.015),1.57,.044,.54,Marble);
 panel(deck+V(0,.376,-.159),1.43,.052,.47,Oxide);
 for(int e:{-1,1}){
 V u=deck+X*(e*.536f);
 box(u+V(-.095,.292,-.48),u+V(.095,.54,-.17),Stone);
 sweep([&](float t){return u+V(0,.055+.4*sin(t*pi/2),-.162-.385*(1-cosf(t*pi/2)));},9,.068,Marble,7);
 V rail=deck+X*(e*.669f);
 turn(rail,Z,{{0,.041},{.057,.041},{.081,.025},{.627,.022},{.653,.041},{.699,.041},{.739,.032},{.755,.002}},Coal,8);
 disk(rail+Z*.723,Z,.028,.024,Gold,8);
 line(rail+Z*.694,rail+Z*.694+Y*.52,.026,Gold);
 for(int j=1;j<=3;j++)line(rail+Y*(j*.122),rail+Y*(j*.122)+Z*.69,.011,Coal,5);}
 for(float h:{.08f,.575f,.664f,.702f})line(deck+V(-.676,0,h),deck+V(.676,0,h),h>.69?.024:.015,h>.69?Gold:Coal);
 for(int i=0;i<9;i++){
 V p=deck+X*((i-4)*.142f);
 sweep([=](float t){return p+V(.046*sin(2*pi*t),-.023*sin(pi*t),.075+.5*t);},7,.009,Coal,4);
 sweep([=](float t){return p+V(-.046*sin(2*pi*t),-.023*sin(pi*t),.075+.5*t);},7,.009,Coal,4);
 disk(p+V(0,-.016,.325),-Y,.021,.014,Gold,6);
 line(p+Z*.563,p+Z*.666,.009,Coal,4);}
}
void entry(){
 V d(21.937,27.509,.3);
 panel(d+Z*1.108,1.073,2.216,.044,Green);
 for(float z:{.072f,.156f,.236f})panel(d+V(0,-.042,z),.94,.03,.013,z<.15?Gold:Teak);
 panel(d+V(0,-.042,.685),.955,.878,.023,Teak);
 for(int k:{-1,1}){
 V p=d+V(k*.226,-.065,.688);
 panel(p,.38,.74,.011,Green);inset(p-Y*.012,.39,.742,.033,.027,Teak);inset(p-Y*.019,.313,.649,.009,.012,Gold);}
 V g=d+V(0,-.05,1.645);
 panel(g,.826,.963,.016,BlueGlass);
 inset(g-Y*.022,.889,1.03,.04,.023,Teak);inset(g-Y*.039,.832,.971,.009,.011,Gold);
 for(int e:{-1,1})line(g+V(.232*e,-.02,-.47),g+V(.232*e,-.02,.47),.011,Teak);
 panel(g-Y*.023,.84,.024,.014,Teak);
 V a=d+V(.403,-.112,.968);panel(a,.104,.385,.015,Gold);
 sweep([=](float t){return a+V(0,-.012-.081*sin(t*pi),-.105+.216*t);},11,.015,Gold,9);
 disk(a-Z*.154,-Y,.022,.018,Coal);
 panel(d+V(0,.02,2.246),1.35,.104,.188,Gold);
 panel(d+V(0,.016,2.46),1.12,.337,.052,Jade);
 for(int i=-3;i<=3;i++)line(d+V(i*.123,-.061,2.3),d+V(i*.123,-.061,2.635),.011,Gold);
 for(int i:{-1,1}){V p=d+V(.596*i,-.182,0);
 turn(p,Z,{{0,.121},{.094,.121},{.133,.103},{.153,.092},{.209,.069},{1.966,.067},{2,.092},{2.056,.098},{2.12,.137},{2.18,.14}},Green,16);
 for(float z:{.132f,.216f,1.97f,2.075f})disk(p+Z*z,Z,z>2?.127:.097,.017,Gold,16);
 for(int r=-3;r<=3;r++){V u=p+V(sin(r*.405)*.07,-cos(r*.405)*.07,.25);line(u,u+Z*1.67,.008,Oxide,5);}}
 panel(d+V(0,.076,-.082),1.347,.153,.655,Granite);
 panel(d+V(0,.083,-.012),1.378,.032,.68,Marble);
 panel(d+V(0,-.136,.001),.9,.018,.307,Coal);
}
void front(){
 for(float x:{19.712f,21.937f,24.161f,26.386f})window(x);
 entry();
 for(float x:{18.72f,27.389f}){
  for(int i=0;i<11;i++)panel({x,27.47f,3.28f+i*.291f},i%2?.365:.468,.278,.245,i%2?Stone:Marble);
  for(float z:{6.31f,6.75f,7.12f})panel({x,27.65,z},.55,.1,.58,Stone);
  turn({x,27.39,7.17},Z,{{0,.19},{.077,.183},{.119,.09},{.202,.16},{.28,.126},{.33,.018}},Marble,10);
 }
 for(int a=0;a<4;a++){
  V o(19.712f+2.2245f*a,27.215,6.51);
  inset(o,2.07,.45,.052,.062,Stone);
  for(int b=-2;b<=2;b++)panel(o+X*(b*.356f),.268,.213,.024,Green);
  disk(o-Y*.079,-Y,.13,.039,Gold,12);disk(o-Y*.12,-Y,.097,.011,Green,12);
 }
 for(float z:{3.43f,3.524f,6.15f,6.847f,6.97f}){panel({23.049,27.49,z},9.11,.067,.366,Stone);line({18.494,27.107,z+.018f},{27.604,27.107,z+.018f},.025,Marble);}
 for(int j=0;j<14;j++){V p(18.83f+.65f*j,27.09,6.008);panel(p,.146,.225,.182,Stone);
  sweep([=](float t){return p+V(0,-.197+.324*t,-.011-.38*t*t);},5,.041,Marble,6);}
 // Sign edge and a continuous drip rail. Keep the original painted sign face.
 for(float z:{2.51f,3.146f}){
 panel({23.049,26.46,z},8.744,.071,.34,Green);
 line({18.686,26.116,z},{27.412,26.116,z},.019,Gold);}
 for(float x:{18.717f,27.38f}){
  panel({x,26.35,2.83},.076,.688,.21,Green);
  line({x,26.124,2.495},{x,26.124,3.176},.017,Gold);
  // Tie the projecting sign to the solid wall.
  sweep([=](float t){return V(x,26.29+1.13*t,3.174+.425*t);},1,.019,Coal);
  loop({x,26.95,3.292},Y*.202,Z*.132,.016,Coal);
 }
 // Cast downpipes with collars and a shaped shoe.
 for(float x:{18.663f,27.439f}){
  V p(x,27.014,.285);
  line(p,p+Z*2.087,.042,Oxide,10);
  line(p+Z*2.885,p+Z*5.7,.048,Oxide,10);
  for(float z:{.139f,1.533f,3.386f,4.53f,5.507f})disk(p+Z*z,Z,.061,.046,Gold,10);
  line(p,p-Y*.125-Z*.066,.05,Oxide);
  turn(p,Z,{{5.505,.048},{5.574,.089},{5.64,.125},{5.703,.125}},Oxide,10);}
}
V post(23.6,23.4,.15),fire(22.1,24.65,.15);
void mailbox(){
 V o=post;
 turn(o,Z,{{0,.327},{.034,.327},{.053,.309},{.067,.284},{.204,.282},{.236,.273},{.261,.253}},Coal,32);
 turn(o,Z,{{.216,.258},{.229,.272},{.245,.268},{.261,.248},{.975,.248},{1.012,.271},{1.032,.271},{1.056,.296},{1.076,.308},{1.118,.31},{1.141,.277},{1.16,.27},{1.187,.202},{1.214,.085},{1.219,.003}},Post,40);
 for(float z:{.242f,.986f,1.121f})disk(o+Z*z,Z,z>1?.302:.263,.009,Gold,40);
 // Hinged access hatch with curved enamel surround, lock, collection card and hood.
 V f=o-Y*.249;
 panel(f+Z*.581,.359,.65,.027,Red);inset(f+V(0,-.027,.551),.335,.557,.013,.009,Post);
 V plate=f+V(0,-.039,.608);panel(plate,.248,.162,.008,Label);inset(plate-Y*.009,.264,.178,.009,.006,Gold);
 for(int a:{-1,1}){
  for(int b:{-1,1})disk(plate+V(a*.118,-.012,b*.077),-Y,.006,.005,Gold,7);
  disk(f+V(-.174,-.029,.537+.182*a),Z,.016,.088,Gold,9);}
 disk(f+V(.118,-.043,.415),-Y,.03,.024,Gold);
 disk(f+V(.118,-.067,.415),-Y,.012,.004,Dark);
 panel(f+V(0,-.029,.866),.393,.094,.005,Dark);
 panel(f+V(0,-.03,.811),.388,.018,.053,Gold);
 panel(f+V(0,-.031,.957),.326,.072,.016,Text);
 for(int e:{-1,1})panel(f+V(.196*e,-.026,.861),.027,.127,.042,Post);
 sweep([=](float t){return f+V(.434*(t-.5),-.079,.915+.018*sin(t*pi));},13,.017,Post,8);
 panel(f+V(0,-.005,.923),.414,.023,.079,Post);
 for(int i=0;i<20;i++){
 float a=i*2*pi/20;V p=o+V(.287*cos(a),.287*sin(a),.08);
 line(p,p+Z*.1,.007,Oxide,5);}
}
void hydrant(){
 V o=fire;
 turn(o,Z,{{0,.181},{.034,.18},{.054,.136},{.109,.128},{.12,.152},{.152,.152},{.168,.123},{.444,.127},{.463,.16},{.494,.16},{.507,.131}},Red,26);
 turn(o,Z,{{.493,.164},{.525,.164},{.532,.145},{.572,.14},{.61,.127},{.64,.101},{.658,.074},{.668,.013}},Yellow,28);
 disk(o+Z*.661,Z,.044,.05,Coal,5);
 for(float z:{.102f,.441f})disk(o+Z*z,Z,.136,.014,Post,24);
 for(int j=0;j<10;j++){
  float t=j*pi*.2;V dr={cosf(t),sinf(t),0};
  for(float z:{.155f,.524f})disk(o+dr*.134+Z*z,Z,.014,.016,Gold,6);}
 for(V a:{-X,-Y,X}){
 V p=o+Z*.319;V b=cross(Z,a);
 float r=a.y<0?.108f:.08f;
 turn(p,a,{{.06,r+.024f},{.173,r+.01f},{.18,r+.017f},{.21,r+.017f}},Red,20);
 turn(p,a,{{.205,r+.011f},{.217,r+.01f},{.242,r-.009f},{.253,.018}},Coal,20);
 disk(p+a*.242,a,.039,.048,Gold,5);
 for(int i=0;i<8;i++){float t=i*.785398f;V q=p+(b*cosf(t)+Z*sinf(t))*(r+.008);
 disk(q+a*.207,a,.011,.023,Gold,6);}
 for(int i=0;i<=10;i++){
 float t=i*.1;V center=p+a*(.238-.124*t)+b*(.038+.055*t)-Z*(.035+.066*t+.108*sin(t*pi));
 V along=norm(-a*.124+b*.055-Z*(.066+.34*cos(t*pi)));
 loop(center,along*.019,norm(cross(along,(i%2)?a:b))*.011,.0025,Oxide,8);}
 }}
void seat(){
 V o(27.72,23.39,.15);
 for(int i=0;i<7;i++){
  float y=i*.068f-.204f;V p=o+V(0,y,.443f+.035f*sq(y/.21f));
  panel(p,.002+1.872,.038,.059,Oakwood);
  line(p+V(-.94,-.056,.017),p+V(.94,-.056,.017),.009,Teak,6);}
 for(int i=0;i<5;i++){
  V p=o+V(0,.219f+i*.023f,.562f+i*.087f);panel(p,1.886,.073,.042,Oakwood);
  line(p+V(-.938,-.037,.036),p+V(.938,-.037,.036),.008,Teak,6);
  for(int k:{-1,1})disk(p+V(.731*k,-.043,0),-Y,.009,.004,Gold,7);}
 for(float x:{-.737f,.737f}){
  V p=o+X*x;
  for(int e:{-1,1}){
   V f=p+Y*(e*.201f);
   disk(f,Z,.064,.024,Coal);
   sweep([=](float t){return f+V(0,-e*.104*sin(t*2.76),.014+.422*t);},7,.03,Coal);
  }
  sweep([=](float t){return p+V(0,-.22+.54*t,.426+.038*sq(2*t-1));},10,.027,Coal);
  line(p+V(0,.191,.426),p+V(0,.326,.925),.026,Coal);
  loop(p+Z*.252,Y*.127,Z*.129,.016,Coal);
  sweep([=](float t){return p+V(0,.214-.48*t,.678-.2*powf(t,6.f));},10,.024,Coal);
  line(p+V(0,-.174,.686),p+V(0,.197,.686),.027,Teak,9);
  loop(p+V(0,-.145,.558),Y*.089,Z*.092,.014,Coal);
 }}
void streetwork(){mailbox();hydrant();seat();}
unsigned char lettering[640*256];
void setup(int phase){
 building=phase==17||phase>=19;street=phase>=18;
 ifstream f("type.raw",ios::binary);f.read((char*)lettering,sizeof(lettering));assert(f);}
void prune(Mesh&m,int i){
 if(i!=121&&i!=96&&i!=97&&i!=99&&i!=138)return;
 auto&v=m.v;
 m.ix.erase(remove_if(m.ix.begin(),m.ix.end(),[&](Tri t){
 V p=(v[t.a].p+v[t.b].p+v[t.c].p)/3;
 if(i==138)return building&&p.x>18.85&&p.x<27.23&&p.z>=3.88&&p.z<5.836&&p.y<27.18;
 if(!street)return false;
 auto inside=[&](V o,float x,float y){return abs(p.x-o.x)<x&&abs(p.y-o.y)<y&&p.z>.157;};
 return inside(post,.351,.394)||inside(fire,.307,.286)||inside({27.72,23.39,0},1,.304);
 }),m.ix.end());}
void create(){
 if(building)front();if(street)streetwork();
 int tot=0;
 for(int i=Coal;i<=Oxide;i++)if(vs[i].size()){
 tot+=is[i].size();addTris(world,i,vs[i].data(),12,vs[i].size(),is[i].data(),is[i].size());}
 cerr<<"Added "<<tot<<" triangles"<<endl;
}
V material(int m,V p,V n){
 const V swatch[]={V(.034,.052,.066),V(.64,.337,.093),V(.34,.134,.049),V(.71,.045,.029),V(1,.54,.066),V(.55,.376,.245),V(.74,.59,.405),V(.017,.116,.098),V(.004),V(.034,.062,.087),V(.059,.192,.14),V(.24,.19,.1),V(.86,.72,.46),V(.071,.033,.014),V(.53,.021,.019),V(.56,.236,.089),V(.22,.2,.195),V(.284,.252,.211),V(.363),V(.079,.088,.068)};
 V a=swatch[m-Coal];float x=p.x+p.y*.39f,y=p.z+p.y*.22f;
 V t=p-post;
 if(m==Label||m==Text){
 float u=.5f+t.x/(m==Label?.248:.326),v=.5f-(t.z-(m==Label?.608:.957))/(m==Label?.162:.072);
 if(n.y<-.9&&u>0&&u<1&&v>0&&v<1){
 int j=(m==Label?96:0)+int(v*(m==Label?160:96));
 a=mix(a,m==Label?V(.028,.012,.009):V(1,.73,.33),lettering[j*640+int(640*u)]/255.f);}}
 float dust=noise(x*22,y*25)*.32f+noise(x*234,y*230)*.68f;
 if(m==Granite||m==Stone||m==Marble)a=a*(.72f+.43f*dust+.12f*noise(x*6,y*12));
 if(m==Teak||m==Oakwood)a=a*(.55f+.58f*noise(p.x*3,180*(p.y+p.z)+3*noise(p.x*2,y*6))+.29f*dust);
 if(m==Red||m==Post||m==Yellow)a=a*(.66f+.4f*dust)*(.67f+.33f*sm(.16,.59,p.z));
 return a;
}
void finish(int m,V p,V n,V d,V a,V&base,V&local,float occ){
 float facing=sat(-dot(n,d));V R=d-n*(2*dot(d,n));
 float edge=powf(1-facing,4);
 if(m==BlueGlass||m==Jade){
  base+=evening::sample(R)*(.26f+.56f*edge);
  if(p.z>5&&p.x<23)base+=V(.72,.416,.2)*(.55+.18*cos(p.x*74));return;}
 bool shiny=m==Gold||m==Coal||m==Red||m==Post||m==Yellow||m==Oxide;
 bool wood=m==Teak||m==Oakwood;
 float strength=m==Gold?.43f:shiny?.124f:wood?.063f:.008f;
 V tint=m==Gold?V(1,.69,.29):V(1);
 V gleam=evening::sample(R);
 float s=sm(-.17f,.41f,R.z);
 base+=tint*gleam*(s*(strength+edge*.23f)*(.32f+.68f*occ));
 V v=norm(V(24.7,27,1.85)-p);
 float warm=powf(sat(dot(v,R)),shiny?23:10);
 if(p.y<26&&p.z<1.7){
 local+=V(1,.55,.236)*(a*(.24f*sat(dot(n,v))+.065f)*occ+tint*strength*warm*2.7f);
 }else if(p.z>3.1){
 float b=sm(5.18,3.08,p.z);local+=a*V(1,.53,.26)*(.042f+.39f*b*sat(-n.z+.27f))*occ;}
 if(m==Text||m==Label)base+=a*(m==Text?.61f:.35f);
}
}
