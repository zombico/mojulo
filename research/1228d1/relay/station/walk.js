()=>{
 let records=[]
 for(let i=0;i<5;i++){
 window.gc?.();px=6;py=1.75;charge=0;swap(i);let seen=new Set(),steps=0,err=''
 function go(x,y,take=false){
 if(err)return
 for(let j=0;j<900;j++){
 let dist=hypot(x-px,y-py)
 if(dist<.064)break
 yaw=atan2(x-px,y-py);keys={KeyW:true};move(.025);steps++;keys={}
 seen.add(here())
 if(j===899){err='stuck '+px+','+py+' to '+x+','+y;return}
 }
 if(take){if(!near())err='too far';else interact()}}
 go(6,14.13,true);go(6,10);go(37,10);go(37,6.93,true);go(37,22);go(19.5,22);go(19.5,25,true)
 records.push([names[i],steps,seen.size,charge,total/3,err])
 $('info').close();yaw=0;charge=0;px=6;py=1.75
 }
 return records
}
