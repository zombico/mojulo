vector<V> spots;
vector<V> normals;
void housewares(){
 auto&m=original[124];for(int j=0;j<m.v.size();j+=24){
 V p;for(int i=0;i<24;i++)p+=m.v[j+i].p;
 spots.push_back(p/24-V(0,0,.028));}
 auto &s=original[123];normals.resize(s.v.size());
 using Key=tuple<int,int,int,uint>;
 map<Key,V> ns;
 auto key=[&](int j){auto&v=s.v[j];return Key(roundf(v.p.x*2000),roundf(v.p.y*2000),roundf(v.p.z*2000),v.col);};
 for(auto f:s.ix){
 V a=s.v[f.a].p,b=s.v[f.b].p,c=s.v[f.c].p;
 V n=norm(cross(b-a,c-a));
 if(abs(n.z)>.96)continue;
 for(int j:{f.a,f.b,f.c}){
 auto&v=ns[key(j)];if(dot(n,v)<0)n=-n;
 V p=s.v[j].p,q=s.v[j==f.a?f.b:f.a].p,r=s.v[j==f.c?f.b:f.c].p;
 v+=n*acosf(clamp(dot(norm(q-p),norm(r-p)),-1.f,1.f));}}
 for(int j=0;j<s.v.size();j++)normals[j]=norm(ns[key(j)]);
}
V smoothNormal(Hit&h,V n){
 auto &s=original[123];auto f=s.ix[h.prim];
 auto get=[&](int j){V v=normals[j];return abs(dot(v,n))<.76f?n:(dot(v,n)<0?-v:v);};
 return norm(get(f.a)*(1-h.u-h.v)+get(f.b)*h.u+get(f.c)*h.v);
}
