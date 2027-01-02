import {lib} from '../fighter-02/setup.mjs'
import {writeFileSync} from 'node:fs'
const {renderScaffoldSvg}=await lib('image-outcomes/scaffold')
const {normalizeImageOutcomeManifest}=await lib('image-outcomes/manifest')
const {CERES,RAMBA,REGIONS}=await lib('gameworld/artesia')
const out=process.argv[2],land=REGIONS[0]
const shot=normalizeImageOutcomeManifest({kind:'image-outcome',title:'The blue lantern',intent:land.says,viewBox:{width:1536,height:1024},camera:{kind:'wide-cinematic'},horizonY:420,vanishingPoint:[800,420],
 forms:[
 {id:'citadel',role:CERES.capital,depthBand:'background',depthRank:1,preserve:'guided',bbox:{x:692,y:235,w:194,h:190}},
 {id:'arch',role:land.blocks[2],depthBand:'midground',depthRank:2,preserve:'guided',bbox:{x:1120,y:10,w:390,h:756}},
 {id:'pier',role:'broken stone pillar',depthBand:'foreground',depthRank:3,preserve:'strict',bbox:{x:984,y:660,w:224,h:312}},
 {id:'hero',role:CERES.heroine,depthBand:'foreground',depthRank:4,preserve:'guided',bbox:{x:160,y:230,w:480,h:780}}],
 overlayZones:[{x:984,y:416,w:224,h:244,label:'Lantern and light'},{x:495,y:325,w:160,h:156,label:RAMBA.name}],
 renderBrief:{style:'Pastel hand-painted coastal adventure',mood:'homecoming',lighting:land.hour,mustPreserve:['empty plinth at 71%, 64%','empty air over the stone','small far citadel'],mayInvent:['weathered masonry','vegetation'],negative:['text','lantern','magical light','fairy','UI']}})
writeFileSync(out+'/stage.svg',renderScaffoldSvg(shot,{control:false}))
writeFileSync(out+'/director.json',JSON.stringify(shot,null,2))
