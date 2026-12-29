#include "parts.h"
#include <iomanip>
int main(){
 using namespace build;
 cout<<setprecision(8)<<"{";bool first=true;
 for(auto kind:{"window","door","post","bench","hydrant"}){
 if(!first)cout<<",";first=false;cout<<'"'<<kind<<"\":[";
 for(int level=0;level<=2;++level){
 auto m=construct(kind,level);if(level)cout<<",";
 cout<<"{\"positions\":[";bool start=true;
 for(auto v:m.vertices){if(!start)cout<<',';start=false;cout<<v.x<<','<<v.y<<','<<v.z;}
 cout<<"],\"slots\":[";start=true;
 for(size_t i=0;i<m.materials.size();i+=2){
 assert(m.materials.at(i)==m.materials.at(i+1));
 if(!start)cout<<',';start=false;cout<<m.materials[i]-Coal;}
 cout<<"]}";}
 cout<<"]";}
 cout<<"}\n";}
