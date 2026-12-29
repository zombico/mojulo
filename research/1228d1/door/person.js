// Groundfall 14, Ren, 13 samples from the original articulated first step.
const data=Uint8Array.from(atob('ACTORDATA'),s=>s.charCodeAt(0)).buffer
const [points,indices,keys]=new Uint32Array(data,0,3)
const poses=new Int16Array(data,12+indices*2),body=new Float32Array(points*13)
const person=gl.createBuffer(),equipment=gl.createBuffer(),index=gl.createBuffer()
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index)
gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(data,12,indices),gl.STATIC_DRAW)
let extras,extent,feet,heading,fore,offset
function dome(x,y,z,rx,ry,rz,C,k=4,lo=-1.57,hi=1.57,start=-PI,end=PI,rows=16,cols=32){
 function at(i,j){
 let a=start+i*(end-start)/cols,b=lo+j*(hi-lo)/rows
 let u=sin(a)*cos(b),v=cos(a)*cos(b),w=sin(b)
 return [[x+rx*u,y+ry*v,z+rz*w],unit([u/rx,v/ry,w/rz])]}
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
 let A=at(i,j),B=at(i+1,j),D=at(i,j+1),E=at(i+1,j+1)
 face(A[0],B[0],E[0],D[0],C,k,undefined,[A[1],B[1],E[1],D[1]])}
}
function suit(x,y,z){
 let cream=0xc2c9cc
 // Pressure helmet with a separate amber-coated visor and metal gasket.
 dome(x,y,z,.153,.172,.177,cream)
 dome(x,y+.011,z+.008,.158,.187,.173,black,4,-.53,.69,-1.34,1.34)
 dome(x,y+.019,z+.011,.156,.19,.173,0x34251a,11,-.46,.59,-1.263,1.263)
 for(let h of [-.159,-.128])drum(x,y,z+h,.158,.026,mid,4,.149,32)
 for(let a of [-1,1]){
 let xx=x+.149*a
 for(let [k,r,c] of [[0,.061,mid],[.017,.052,steel],[.027,.041,black],[.032,.031,ochre]]){
 line([xx+k*a,y-.024,z],[xx+(k+.017)*a,y-.024,z],r,c,4,24)
 line([xx+(k+.017)*a,y-.024,z],[xx+(k+.018)*a,y-.024,z],r,c,4,24,.0001)}
 bevel(xx,y-.031,z+.069,.04,.083,.039,ink);box(xx+a*.021,y-.028,z+.073,.006,.046,.011,blue,2)
 for(let j=0;j<4;j++)box(x+.12*a,y+.048+j*.012,z-.076,.027,.007,.018,ink)
 }
 bevel(x,y-.167,z-.352,.354,.199,.474,0x424956,4,.04)
 bevel(x,y-.267,z-.337,.31,.051,.349,cream)
 for(let i=0;i<6;i++)box(x,y-.301,z-.366+i*.02,.184,.018,.009,ink)
 for(let j of [-1,1]){
 let xx=x+j*.154
 drum(xx,y-.187,z-.554,.058,.359,0x7c8689,4,.058,16)
 drum(xx,y-.187,z-.253,.063,.032,ink)
 line([xx,y-.187,z-.206],[x+j*.13,y-.104,z-.124],.024,ink)
 let p=[x+j*.117,y-.19,z-.195],m=[x+j*.127,y-.001,z-.141],k=[x+j*.106,y+.103,z-.284]
 beam(p,m,.059,.029,ink,4,X);beam(m,k,.055,.019,ink,4,X)
 beam(k,[x+j*.089,y+.116,z-.525],.049,.024,ink,4,X)
 bevel(k[0],k[1]+.01,k[2]-.064,.07,.03,.049,steel)
 }
 bevel(x,y+.111,z-.318,.167,.041,.123,ink)
 sign(x,y+.134,z-.299,.14,.048,6,9)
 box(x,y+.138,z-.351,.062,.006,.008,blue,2)
}
let lastPose=-1
function rig(t){
 if(lastPose===t)return
 lastPose=t;const j=min(keys-2,floor(t*(keys-1))),h=t*(keys-1)-j
 let k0=j*points*6,delta=points*6
 heading=.395;fore=sqrt(1-heading*heading);offset=[-1.06,-1.18,0]
 let bounds=[1,1,0,0],low=[10,10,10],high=[-10,-10,-10],feetPos=[[0,0,0],[0,0,0]],head=[0,0,0]
 function turn(A,i){
 let x=A[i],y=A[i+1],nx=A[i+3],ny=A[i+4]
 let a=A[i]=x*heading+y*fore+offset[0],b=A[i+1]=y*heading-x*fore+offset[1]
 A[i+3]=nx*heading+ny*fore;A[i+4]=ny*heading-nx*fore
 for(let j=0;j<3;j++){low[j]=min(low[j],A[i+j]);high[j]=max(high[j],A[i+j])}
 }
 for(let i=0;i<points;i++){
 let o=i*13,m=k0+i*6
 for(let k=0;k<6;k++)body[o+k]=(poses[m+k]*(1-h)+poses[m+delta+k]*h)/(k<3?8000:30000)
 body[o+2]+=1.676
 let x=body[o],y=body[o+1],z=body[o+2]
 if(i<96){for(let k=0;k<3;k++)head[k]+=body[o+k]/96}
 let limb=i>=6010&&i<7980&&abs(x)>.15
 let color=z<.16?0x262e35:z<.823?0x424a53:limb?0xc0c7c6:0x9ea9af
 if(limb){
 if(z<.988)color=0x232c33
 if((z>1.24&&z<1.305)||(z>1.03&&z<1.069))color=0xde7327
 if(abs(z-1.22)<.018||abs(z-1.003)<.021)color=0x374657
 }else{
 if(z>.885&&z<.97)color=0x29313a
 if(z>.992&&z<1.16)color=0x666d71
 if(z>1.265&&z<1.317)color=0xcc6826
 if(z>.196&&z<.246)color=0xe68b30
 if(z>.405&&z<.55)color=0x252f3a}
 let pad=.012+.0032*sin(106*z+2*sin(x*30)+y*19)+.0023*sin(185*z-9*x)
 if(z<.156)pad=.001
 body[o]+=pad*body[o+3];body[o+1]+=pad*body[o+4];body[o+2]+=pad*body[o+5]
 body[o+6]=(color>>16)/255;body[o+7]=((color>>8)&255)/255;body[o+8]=(color&255)/255
 body[o+9]=limb?13:10;body[o+10]=3;body[o+11]=x;body[o+12]=z
 turn(body,o)
 if(z<.071){let foot=feetPos[i<14000?0:1];foot[0]+=body[o];foot[1]+=body[o+1];foot[2]++}
 }
 feet=feetPos.flatMap(v=>v[2]?[v[0]/v[2],v[1]/v[2]]:[50,50])
 gl.bindBuffer(gl.ARRAY_BUFFER,person);gl.bufferData(gl.ARRAY_BUFFER,body,gl.DYNAMIC_DRAW)
 verts=[];room=3;suit(head[0],head[1],head[2]+.009);room=0
 let A=new Float32Array(verts);extras=A.length/13
 for(let k=0;k<A.length;k+=13)turn(A,k)
 for(let a of [low[0],high[0]])for(let b of [low[1],high[1]])for(let c of [low[2],high[2]]){let u=project(a,b,c);bounds[0]=min(bounds[0],u[0]);bounds[1]=min(bounds[1],u[1]);bounds[2]=max(bounds[2],u[0]);bounds[3]=max(bounds[3],u[1])}
 verts=null;extent=bounds;actor={low,high}
 gl.bindBuffer(gl.ARRAY_BUFFER,equipment);gl.bufferData(gl.ARRAY_BUFFER,A,gl.DYNAMIC_DRAW)
}
