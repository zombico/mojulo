const $=id=>document.getElementById(id),{sin,cos,PI,hypot,max,min,abs}=Math,cl=(x,l,h)=>max(l,min(x,h)),fmt=x=>x.toFixed(2),V=(...a)=>new T.Vector3(...a)
const renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true,preserveDrawingBuffer:true})
renderer.setPixelRatio(min(1.6,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.06,650)
scene.background=new T.Color(0xe9ede9);scene.fog=new T.FogExp2(0xebece3,.0055)
const sun=new T.DirectionalLight(0xffecd5,2.23)
sun.position.set(53,68,127);sun.target.position.set(89,0,96);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-50,right:50,bottom:-46,top:46,near:1,far:175})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.021;sun.shadow.bias=-.00016;sun.shadow.radius=2.3
scene.add(sun,sun.target,new T.HemisphereLight(0xfffefa,0xe5cfb6,1.62))
const sea=new T.Mesh(new T.PlaneGeometry(960,960),new T.MeshStandardMaterial({color:0x779b9d,roughness:.78}))
sea.rotation.x=-PI/2;sea.receiveShadow=true;scene.add(sea)
function rebuild(){
 if(city){scene.remove(city);city.geometry.dispose()}
 xyz=[];rgb=[];labels=[];blocks=[]
 allocate();ground();surroundings()
 {G.xs.forEach((x,i)=>{if(i===3&&view)renderHall();else house(x,i)});light()}
 {market(91,0);market(102,1)}
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals()
 city=new T.Mesh(geo,mat);city.castShadow=city.receiveShadow=true;scene.add(city);renderer.shadowMap.needsUpdate=true;dirty=true
}
