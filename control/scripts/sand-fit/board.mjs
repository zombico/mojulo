import sharp from 'sharp'
import fs from 'node:fs'
const skin=process.argv[2]==='body'
const list=skin?['Fingernail','Finger joint','Palm','Ankle','Elbow','Knee','Navel','Chest pigment','Forearm hair · male','Forearm hair · female']:['Ama   /   32','Erik   /   54','Ren   /   27','Leela   /   44','Nora   /   65','Rafi   /   37']
const w=skin?456:904,h=skin?220:454,W=2*w+102,H=list.length/2*h+176
const tiles=[]
let labels=''
function label(x,y,t,size=18,c='#e2b783',family='DejaVu Sans'){labels+='<text x="'+x+'" y="'+y+'" font-family="'+family+'" font-size="'+size+'" fill="'+c+'">'+t+'</text>'}
label(34,54,skin?'Skin studies':'Six faces, one performance',skin?34:44,'#f1ede8','DejaVu Serif')
label(34,92,skin?'MOJULO   /   SAND      •      Resting skin atlas samples':'MOJULO   /   SAND       •       “Look up. The lights are back.”       /       1.033 s       /       Same head, lighting and acting track within each pair',skin?16:23)
for(let i=0;i<list.length;i++){
 const x=34+(i%2)*(w+34),y=144+Math.floor(i/2)*h
 if(i<2){label(x,y-9,skin?'BASE':'01     BASE MATERIAL',skin?15:19);label(x+w/2+4,y-9,skin?'SAND':'02     FITTED SAND',skin?15:19)}
 if(skin){
  for(let j=0;j<2;j++){
   const b=await sharp(fs.readFileSync('/tmp/skin/'+i+'-'+j+'.rgba'),{raw:{width:144,height:144,channels:4}}).resize(224,174,{fit:"fill"}).png().toBuffer()
   tiles.push({left:x+232*j,top:y,input:b})
  }
 }else{
  const b=await sharp('/tmp/fit'+i+'.jpg').resize(904,410,{position:'center'}).png().toBuffer()
  tiles.push({left:x,top:y,input:b})
 }
 label(x,y+h-15,list[i],skin?17:21,'#f4ede4')
}
tiles.push({left:0,top:0,input:Buffer.from('<svg width="'+W+'" height="'+H+'" xmlns="http://www.w3.org/2000/svg">'+labels+'</svg>')})
await sharp({create:{width:W,height:H,channels:3,background:'#19191b'}}).composite(tiles).jpeg({quality:96,chromaSubsampling:'4:4:4'}).toFile('../../'+(skin?'Sand-Skin':'Six-Faces')+'.jpg')
