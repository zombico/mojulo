let role=${SURFACES ? 'mat.part.w' : '0.'};
 if(role>0.){
   let p=v.world;
   let cam=u.eye.xyz;
   let vdir=normalize(cam-p);
   let floorH=p.z<.013 && n.z>.88;
   let wall=abs(p.x)>(mat.aisle.z-.04) || p.y>(mat.aisle.w-.1);
   let planar=select(vec2f(select(p.x,p.y,abs(n.x)>.72),p.z),p.xy,abs(n.z)>.76);
   let pixelSpan=surfaceWidth(gx,gy,abs(n.x)>.72,abs(n.z)>.76);
   let grain=surfaceDetail(planarNoise(planar*111.),pixelSpan*111.);
   let cloud=surfaceDetail(planarNoise(planar*3.2),pixelSpan*3.2);
   let pit=surfaceDetail(planarNoise(planar*37.+cloud),pixelSpan*37.);
   let leak=surfaceDetail(planarNoise(planar*vec2f(27.,1.56)+pit*.36),pixelSpan*vec2f(27.,1.56));
   let chips=smoothstep(.7,.99,pit*.63+cloud*.28+grain*.26);
   if(role==2. || role==5.){a=mix(v.c,tx.rgb,tx.a*(.94-.72*chips));}
   let rust=vec3f(.27,.088,.029);
   a=mix(a,select(rust,vec3f(.38,.33,.26),wall),chips*select(.47,.84,wall));
   a*=.62+.36*grain+.26*cloud-.33*smoothstep(.55,.93,leak);
   if(wall){a*=.51+.49*smoothstep(.0,.95,p.z);}
   let sunH=lamps[0].c.rgb;
   let amber=lamps[3].c.rgb;
   var bulb=vec3f(.045,.063,.082)*(.76+.42*n.z);
   var shine=vec3f(0.);
   let ripple=surfaceDetail(planarNoise(planar*vec2f(12.,66.)+cloud),pixelSpan*vec2f(12.,66.));
   var N=normalize(n+vec3f(pit-.5,grain-.5,leak-.5)*select(.055,.12,floorH));
   let bounce=reflect(-vdir,N);
   var floorGap=1e4;
   for(var k=0;k<8;k++){floorGap=min(floorGap,padDistance(p.xy,mat.areas[k]));}
   let visibility=mix(.39,1.,smoothstep(0.,.65,floorGap+p.z*.53));
   for(var i=0;i<3;i++){
     let key=localVisibility(p,n,i);
     let q=lamps[i].p.xyz-p;
     let l=normalize(q);
     bulb+=key*sunH*11.*(.014+max(0.,dot(l,N)))/(1.+dot(q,q));
     let stripRay=vec3f(q.x,sign(q.y)*max(0.,abs(q.y)-.94),q.z);
     shine+=key*sunH*pow(max(dot(bounce,normalize(stripRay)),0.),select(61.,134.,floorH))*1.2;
     let sideId=select(3,6,p.x>=0.)+i;
     let sideLight=localVisibility(p,n,sideId);
     let s=lamps[sideId].p.xyz-p;
     bulb+=sideLight*amber*4.1*(.018+max(dot(N,normalize(s)),0.))/(.39+dot(s,s));
     shine+=sideLight*amber*pow(max(dot(bounce,normalize(s)),0.),72.)*.81;
   }
   for(var j=0;j<3;j++){
     let source=lamps[9+j].p.xyz;
     let rear=localVisibility(p,n,9+j);
     let q=source-p;
     bulb+=rear*amber*5.1*(.04+max(0.,dot(N,normalize(q))))/(.21+dot(q,q));
     shine+=rear*amber*pow(max(dot(bounce,normalize(q)),0.),94.)*.7;
   }
   let phase=sin(u.extra.y*.81);
   let eyeLamp=lamps[12].p.xyz;
   let aim=vec3f(phase*(mat.aisle.z*.582),lamps[1].p.y-.04,0.);
   let axis=normalize(aim-eyeLamp);
   let along=clamp((eyeLamp.z-p.z)/max(.01,eyeLamp.z),0.,1.);
   let white=localVisibility(p,n,12)*(1.-smoothstep(.64,1.19,distance(p.xy,mix(eyeLamp,aim,along).xy)));
   bulb+=sunH*white*1.8;
   let r=eyeLamp-cam;
   let ray=-vdir;
   let co=dot(axis,ray);
   let travel=clamp((dot(r,ray)*co-dot(r,axis))/max(.001,1.-co*co),0.,distance(aim,eyeLamp));
   let closest=r+axis*travel;
   let gap=length(closest-ray*dot(closest,ray))/(.14+.127*travel);
   let shaftH=exp(-gap*gap*1.56-travel*.32)*step(.05,dot(closest,ray))*smoothstep(-.25,.35,length(cam-p)-dot(closest,ray));
   if(floorH){
      a=vec3f(.065,.092,.11)*(.51+cloud*.5+grain*.45);
      let mark=abs(abs(p.x)-mat.aisle.x);
      let paint=surfaceBand(mark,.054,pixelSpan.x)*surfaceRepeat(p.y*.7,.79,pixelSpan.y*.7);
      a=mix(a,vec3f(.78,.39,.066),paint*(1.-chips));
      let grate=surfaceBand(abs(p.x)-mat.aisle.y,.091,pixelSpan.x);
      let slots=surfaceRepeat(p.y*15.,.18,pixelSpan.y*15.);
      a*=mix(1.,mix(.14,1.8,slots),grate);
      a*=1.-.61*surfaceRepeat(p.y*.6-.495,.01,pixelSpan.y*.6);
      let streak=(.13+1.31*ripple)*(.34+.7*cloud);
      let overhead=localVisibility(p,n,select(select(0,1,p.y>(lamps[0].p.y+lamps[1].p.y)*.5),2,p.y>(lamps[1].p.y+lamps[2].p.y)*.5));
      shine+=streak*(overhead*sunH*.28*exp(-abs(p.x)*4.)+localVisibility(p,n,9)*amber*.65*exp(-abs(p.x-lamps[9].p.x)*3.2)*smoothstep(3.,15.,p.y)+sunH*.68*white);
      shine*=.64+.85*ripple;
   }
   let hazeH=1.-exp(-length(cam-p)*.012);
   var col=(a*bulb+shine*select(.09,.73,!wall)*(.43+.55*grain))*visibility;
   // Part-local wet enamel, oxidised bolts and exposed aggregate.
   if(role>=4.){
     let q=p-mat.part.xyz;
     let pix=max(length(gx),length(gy));
     let cavity=${QS.get('contact')==='0' ? '0.' : 'clamp(v.k.x,0.,1.)'};
     let concrete=role==6.;
     let alloy=role==7.;
     let part_patch=fibreNoise(q*5.7);
     let fleck=surfaceDetail(fibreNoise(q*46.3),vec2f(pix*46.3));
     let grit=surfaceDetail(fibreNoise(q*152.),vec2f(pix*152.));
     let fall=fibreNoise(q*vec3f(29.,31.,1.84)+fleck*.36);
     let dust=surfaceDetail(fibreNoise(q*284.),vec2f(pix*284.));
     let part_edge=smoothstep(.014,.16,1.-max(abs(n.z),max(abs(n.x),abs(n.y))));
     let local=vec2f(q.x,q.z-mat.flange.x);
     let radial=length(local);
     let part_angle=atan2(local.y,local.x);
     let boltPhase=fract(part_angle*3.8197186)-.5;
     let flange=select(0.,1.,mat.flange.y>0.);
     let corroded=flange*exp(-18.*abs(radial-mat.flange.y)-8.*abs(boltPhase))*smoothstep(.35,.65,-q.y);
     let part_lip=flange*(exp(-abs(radial-mat.flange.z)*110.)+exp(-abs(radial-mat.flange.w)*140.));
     let baseWet=1.-smoothstep(0.,.23,q.z);
     let part_streak=smoothstep(.57,.88,fall*.7+part_patch*.3);
     let wear=.29*part_patch+.41*fleck+.30*grit+.095*part_edge+.18*cavity+.2*corroded+.088*part_lip;
     let part_broken=smoothstep(.706,.789,wear);
     let part_oxide=mix(vec3f(.038,.014,.006),vec3f(.48,.133,.025),grit);
     let part_cut=smoothstep(.73,.91,grit+.23*part_edge+.14*part_lip);
     var paint=v.c;
     if(role==5.){paint=mix(paint,tx.rgb,tx.a*(1.-smoothstep(.64,.83,wear)));}
     paint*=.46+.53*part_patch+.63*grit-.36*part_streak;
     paint=mix(paint,part_oxide,clamp(part_broken*.96+.36*part_streak+.38*corroded,0.,1.));
     paint=mix(paint,vec3f(.41,.38,.32),part_cut*.71*part_broken);
     if(concrete){
       let aggregate=smoothstep(.52,.85,fleck*.66+grit*.34);
       paint=vec3f(.32,.26,.19)*max(.04,-.08+.61*part_patch+.65*grit+.92*aggregate-.25*baseWet);
       paint=mix(paint,vec3f(.047,.032,.014),.64*part_streak);
       paint*=1.-.71*smoothstep(.55,.86,fall*.65+fleck*.35);
     }
     let bump=vec3f(grit-.5,fleck-.5,dust-.5);
     let part_normal=normalize(n+bump*select(.21+.29*part_broken,.62,concrete));
     let part_spec=reflect(-vdir,part_normal);
     let part_water=normalize(vec3f(.46,-.53,.76));
     let part_warm=normalize(vec3f(-.88,.11,.44));
     let part_rim=pow(1.-clamp(dot(n,vdir),0.,1.),3.);
     let part_cold=vec3f(.77,.94,1.);
     // The long top faces have few interior vertices. Integrate both housing footprints
     // here to attenuate the room fill in the space beneath the overhanging parts.
     let part_underside=(1.-smoothstep(.58,.92,q.z))*smoothstep(.1,.85,n.z);
     let padA=padDistance(q.xy,mat.pads[0]);
     let padB=padDistance(q.xy,mat.pads[1]);
     let part_shelter=1.-.89*exp(-min(padA,padB)*4.3)*part_underside;
     let part_feet=padDistance(vec2f(abs(q.x),q.y),mat.pads[2]);
     let part_shoe=1.-.86*exp(-part_feet*23.)*part_underside*(1.-smoothstep(.628,.67,q.z));
     let access=max(.035,pow(1.-cavity,2.1))*part_shelter*part_shoe;
     let part_key=max(0.,dot(part_normal,part_water));
     let part_env=.126+part_key*.53+.16*max(0.,part_normal.z);
     let part_wet=select(.54+.49*grit+.55*part_rim,.12+.5*baseWet,concrete);
     let part_lobe=pow(max(0.,dot(part_spec,part_water)),select(74.,26.,concrete));
     let warmLobe=pow(max(0.,dot(part_spec,part_warm)),76.);
     let part_tube=exp(-abs(part_spec.z-.72)*62.)*smoothstep(-.1,.52,-part_spec.y);
     let part_glint=pow(max(0.,dot(part_spec,normalize(vec3f(.78,.35,.55)))),146.);
     let wetSky=part_cold*(1.08*part_lobe+1.8*part_tube+2.35*part_glint+.25*part_rim)+amber*warmLobe*1.34;
     let polish=select(.66,1.22,alloy)*part_wet*(1.-.7*part_broken);
     col=paint*(bulb*.7+part_cold*part_env+amber*.14*max(0.,dot(part_warm,n)))*mix(.035,1.,access);
     let part_bead=smoothstep(.68,.84,grit*.6+dust*.4+.11*part_edge);
     let part_spark=part_bead*(part_key+.11)*select(.55,1.42,alloy);
     col+=(shine*.8+wetSky+part_cold*part_spark)*polish*access;
   }
   col+=sunH*shaftH*.56;
   if(role==3.){col=v.c*4.45;}
   return shown(mix(col,vec3f(.068,.117,.147),hazeH));
 }
