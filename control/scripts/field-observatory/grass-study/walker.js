import {height} from './field.js';
const {sin,cos,PI}=Math;
export function pose(t){
  const y=t-2.5,x=.66*sin(.68*y);
  return [x,y,height(x,y),1];
}
export function walker(t){
  const out=[],[x,y,z,sign]=pose(t),theta=-Math.atan(.45*cos(y*.68))+(sign<0?PI:0);
  const gait=sin(5.5*y),bob=.043*gait*gait;
  function shape(cx,cy,cz,w,d,h,color,angle=0,flare=0){
    function v(i,j){
      const a=i*PI/6,b=j*PI/6,k=sin(b)*(1-flare*cos(b));
      const u=w*cos(a)*k,l=d*sin(a)*k,q=h*cos(b);
      const X=u+cx,Y=l*cos(angle)-q*sin(angle)+cy;
      const light=.81+.22*cos(a+.5)*sin(b)+.16*cos(b);
      out.push(x+X*cos(theta)-Y*sin(theta),y+X*sin(theta)+Y*cos(theta),z+cz+l*sin(angle)+q*cos(angle),5,...color.map(n=>light*n/255),0);
    }
    for(let i=0;i<12;i++)for(let j=0;j<6;j++){
      v(i,j);v(i+1,j);v(i,j+1);v(i+1,j);v(i+1,j+1);v(i,j+1);
    }
  }
  const coat=[207,73,32],boot=[68,46,37],strap=[115,58,29],hat=[238,190,104];
  for(const side of [-1,1]){
    const f=gait*side;
    shape(side*.111,f*.14,.47,.093,.105,.44,[47,60,61],.36*f);
    shape(side*.111,.04+f*.29,.105+.12*Math.max(0,cos(5.5*y)*side*sign),.1,.16,.115,boot);
    shape(.256*side,-.14*f,1.132+bob,.084,.105,.335,coat,-f*.48);
    shape(.256*side,-.29*f,.84+bob,.067,.08,.10,boot);
  }
  shape(0,0,1.05+bob,.26,.21,.46,coat,0,.48);
  shape(0,0,1.525+bob,.155,.157,.19,[195,119,76]);
  shape(0,-.052,1.544+bob,.164,.155,.18,boot);
  shape(0,0,1.39+bob,.23,.211,.083,[248,135,43]);
  shape(0,-.199,1.17+bob,.188,.113,.246,strap);
  shape(0,-.229,1.243+bob,.19,.103,.121,[171,96,46]);
  shape(0,-.333,1.19+bob,.022,.013,.048,hat);
  shape(0,0,1.637+bob,.344,.337,.037,hat,.08);
  shape(0,0,1.685+bob,.19,.185,.122,hat);
  shape(0,0,1.672+bob,.195,.195,.034,strap);
  return new Float32Array(out);
}
