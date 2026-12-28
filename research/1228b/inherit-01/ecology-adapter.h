#include "ecology.h"
Plot plants[2][S];
void grow(){
 for(int zone=0;zone<2;zone++){
 for(int j=0;j<S;j++){
 float x=(j%M-72)*.58f-(zone?205.6f:0),z=(j/M-72)*.58f;
 Ground g=at(x,z);
 soil[j]={x,z,sat(.16f+.79f*expf(-max(0.f,g.d)/7)+.18*g.b),shadeAt(x,z),g.p,sat(1-g.d/7),sat(.43+ns(x*.53,z*.53)),0,g.h};}
 vector<Plot> tmp;update(tmp,5);memcpy(plants[zone],tmp.data()+60*S,sizeof plants[zone]);}}
Plot population(float x,float z){
 int zone=x< -100;
 return plants[zone][clamp(72+int(roundf(z/.58f)),0,143)*M+clamp(72+int(roundf((x+(zone?205.6f:0))/.58f)),0,143)];}
