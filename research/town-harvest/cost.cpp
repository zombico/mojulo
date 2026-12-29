#include "parts.h"
int main(){
 for(auto key:{"window","door","post","bench","hydrant"}){
 cout<<key;for(int j=0;j<3;j++){auto m=build::construct(key,j);cout<<" "<<m.faces.size();}cout<<endl;}}
