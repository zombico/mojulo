// High-contrast bands on the shelf coordinates keep the upwind wing readable.
function fleetPaint(base,craft){
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})
 const transport=craft==='transport'
 material.customProgramCacheKey=()=>craft
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 body;\nattribute vec3 localOrigin;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\n body = position + localOrigin;')
  shader.fragmentShader='varying vec3 body;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  float x=body.x,y=abs(body.y),z=body.z;
  vec3 navy=vec3(.013,.066,.12), ivory=vec3(.99,.96,.83), orange=vec3(.99,.13,.012);
  vec3 coat=diffuseColor.rgb;
  ${transport?`
    float band=z-.16*max(-x-3.,0.);
    coat=mix(vec3(.76,.82,.85),ivory,.2);
    if(band<3.4)coat=navy;
    if(band>2.7&&band<3.24)coat=orange;
    if(y<2.23&&z>3.55&&z<4.14&&x> -7.3&&x<8.7&&fract((x+1.)*.67)<.40)coat=navy;
    if(x>10.46&&x<14.44&&z>3.73&&z<4.72&&fract(1.21*x)>.09)coat=navy;
    if(x< -8.8&&z>5.13)coat=z>9.6?orange:navy;
    if(x< -9.8&&z>6.1&&z<9.5&&fract((z+x*.43)*.64)<.23)coat=ivory;
    if(y>14.85||(x< -10.1&&y>5.4))coat=y>17.4||x< -10.1?orange:navy;
    if(y>16.7&&y<17.4)coat=ivory;
  `:`
    vec3 blue=vec3(.042,.27,.55);
    coat=y>.8?blue:vec3(.57,.69,.78);
    if(z<1.65)coat=navy;
    if(x>2.16&&x<5.56&&z>2.68)coat=mix(navy,blue,smoothstep(2.76,3.47,z));
    if(x< -2.9&&z>2.83)coat=z>4.56?ivory:blue;
    if(y>3.62||(x< -5.4&&y>1.91))coat=ivory;
    if(y>4.15||x>7.1)coat=orange;
    if(z>2.28&&z<2.53)coat=blue;
  `}
  diffuseColor.rgb=coat;
  `)
 }
 return material
}
