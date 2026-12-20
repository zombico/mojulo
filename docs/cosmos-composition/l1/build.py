"""Build the reviewer board offline from the branch checkout. Python 3.10+."""
from pathlib import Path
from html import escape
import sys, json, re
here = Path(__file__).resolve().parent
root = here.parents[2]
out = Path(sys.argv[1] if len(sys.argv)>1 else '.')
out.mkdir(exist_ok=True,parents=True)
brief=(here/'reconstruct.md').read_text()
rev='3b688c9ed04730010c71e4558fd048bda4c17d35'
contracts=re.findall(r'^\d\. \*\*(.+?)\*\* (.+)$',brief,re.M)
assert len(contracts)==6
study='docs/cosmos-composition/study-00.mjs'
g='control/lib/graph/'
m='control/lib/mcp/tools/'
checks=[
('Propose a scoped edit and surface assumptions. Preserve every unrelated value.',
 'Source evidence', 'The routing index defers vocabulary and separates proposal from execution. The patch handler accepts an existing reference. Reliable interpretation by an unfamiliar agent still needs testing.',
 'Ask for dusk. Compare the entire accepted description against the original with only the outdoor hour changed.',
 [(m+'context.js',80,'register-INVARIANT'),(m+'context.js',285,'STANDING_RULE_FLOOR'),(m+'sketch-mint.js',1132,'patch !==')]),
('An accepted edit has one identity across inspection, play and delivery. A local exception survives changes to shared defaults.',
 'Open integration test','Two authoring paths call the same resolver. The save path restricts archival to selected kinds. Neither fact proves a shared world revision or general undo.',
 'Reopen the project in a fresh session. Identify the same door from both sides, reject a blocked move, undo a valid edit and compare a replay.',
 [(m+'compose-world.js',327,'resolveWorldScene'),(m+'sketch-mint.js',876,'resolveWorldScene'),(m+'sketch-mint.js',1302,'REVISIONED_KINDS'),(g+'worlds/world-scene.js',500,'resolveWorldScene')]),
('An opening has one location and scale. The approach, room and walkable route agree there.',
 'Partial result','The prior source pair used a common look and distinct descriptions. The room omitted weather. Neither shelter nor physical adjacency was measured.',
 'Walk through in both directions. Change the shared finish once and check the hand-painted door and the opening remain intact.',
 [(g+'era/geocube.js',605,'readGeocube'),(g+'era/geocube.js',1564,'lowerGeocube'),(study,19,'room.show')]),
('Resolve precipitation, shelter, material and time for each surface. Track moisture separately from displacement.',
 'Measured in isolation','In the synthetic soil probe, increasing softness doubled mark strength from 0.24 to 0.48. The hard sample left no mark. Passing downpour directly produced zero wetness. The complete renderer was outside this test.',
 'Repeat with the actual room, exposed soil and stone. Measure direct rain, water carried by a boot and drying on the same clock.',
 [(g+'weather/weather.js',307,'skyAt'),('control/scripts/webgpu-geocube/soil.mjs',12,'weather(mode)'),(study,31,'sample('),(study,53,'storm')]),
('A visible change should be traceable to an object, a changed property and an accepted revision.',
 'Source edit verified','The archived pair passes an exact parsed comparison for the hour edit. Lighting code exists. No matched image comparison, object selection or human review was performed in that trial.',
 'Render from the same camera before and after. Explain which surfaces changed and why. Report machine checks and human judgments separately.',
 [(study,25,'expected'),(g+'polygonizer/vexar.js',2,'directional'),(m+'sketch-model-export.js',1304,'resolveWorldScene')]),
('Produce a self-contained playable build and a separately editable project. Neither can depend on the author’s session.',
 'Delivery target','A WebGPU page builder and a scene export path exist. A page alone cannot establish offline play, interaction, save or recovery.',
 'With the network off, cold-start on a supported browser. Walk through, save, reload and compare the scene with the accepted source.',
 [(m+'sketch-model-export.js',1209,'webgpuPage'),(g+'scene/webgpu-page.js',18,'webgpuPage'),(g+'scene/webgpu-page.js',15,'bakePack')])]
cards=[]
for (heading,body),(contract,status,finding,test,refs) in zip(contracts,checks):
    proof=[]
    for path,ln,needle in refs:
        lines=(root/path).read_text().splitlines()
        assert needle in lines[ln-1], (path,ln,lines[ln-1])
        proof.append([path,ln,lines[ln-1].strip()])
    cards.append(dict(heading=heading,body=body,contract=contract,status=status,finding=finding,test=test,refs=proof))
svg=(here/'motherboard.svg').read_text()
html=(here/'viewer.html').read_text().replace('<!--BOARD-->',svg).replace('/*PAYLOAD*/',json.dumps(dict(rev=rev,cards=cards,brief=brief)).replace('<',r'\u003c'))
(out/'Mojulo-L1.html').write_text(html)
(out/'Mojulo-L1.md').write_text(brief)
