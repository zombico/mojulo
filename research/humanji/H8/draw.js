function render(pieces,w,h,angle,focus,mask,split=false){
 const f=focus,scale=h/f[3],a=angle*Math.PI/180,s=Math.sin(a),c=Math.cos(a)
 const z=new Float32Array(w*h).fill(-1e6),ids=new Int32Array(w*h).fill(-1),data=new Uint8ClampedArray(w*h*4)
 const colors=Object.fromEntries(Object.entries(palette).map(([k,v])=>[k,[1,3,5].map(i=>parseInt(v.slice(i,i+2),16))]))
 for(let id=0;id<pieces.length;id++){
 let {layer,p,r}=pieces[id];if(!mask[layer]||split&&layer===4&&p[0]>0)continue
 const dx=p[0]-f[0],dz=p[2]-f[2],X=w*.5+(dx*c+dz*s)*scale,Y=h*.5+(p[1]-f[1])*scale,Z=(dz*c-dx*s)*scale
 let [rx,ry,rz]=r.map(v=>v*scale),rw=Math.hypot(rx*c,rz*s),rh=rx*rz/rw,skew=c*s*(rz*rz-rx*rx)/(rw*rw)
 let L=Math.max(0,Math.ceil(X-rw)),R=Math.min(w-1,X+rw),B=Math.min(h-1,Y+ry)
 for(let y=Math.max(0,Math.ceil(Y-ry));y<=B;y++){
 let q=1-((y-Y)/ry)**2
 for(let x=L;x<=R;x++){
 let b=q-((x-X)/rw)**2;if(b<0)continue
 let d=Z+skew*(x-X)+rh*Math.sqrt(b),i=y*w+x
 if(d>z[i]){z[i]=d;ids[i]=id}
 }}}
 for(let i=0;i<z.length;i++){
 let d=z[i],id=ids[i];if(id<0)continue
 let piece=pieces[id],rgb=colors[piece.col],edge=0,shade=0
 function diff(k){let v=z[i+k]-d;if(!Number.isFinite(v)||v< -10){edge++;return -1.6}return Math.min(2,v)}
 let x=diff(-1)-diff(1),y=diff(-w)-diff(w),m=Math.sqrt(x*x+y*y+4)
 for(let k of [-4,4,4*w,-4*w,-10*w-6,10*w+6]){let v=z[i+k]-d;if(v>3&&v<52)shade+=.049}
 let light=.65+.55*(-x*.44-y*.61+1.36)/m-shade-edge*.11
 let spec=Math.pow(Math.max(0,(-x*.23-y*.31+1.84)/m),15)*23
 for(let j=0;j<3;j++)data[i*4+j]=rgb[j]*light+spec+6
 data[i*4+3]=255
 }
 return {data,ids}
}
