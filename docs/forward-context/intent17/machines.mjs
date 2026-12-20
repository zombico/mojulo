// Each nonempty row declares opcode, required facts, emitted fact and description.
export const raw=[
`R|-|route|Plot the depot-to-clinic route through the storm
T|route|shelter|Fit a waterproof moving canopy to the route, leaving the parcel open
U|route|arcade|Find a continuous roofed arcade on the route
V|arcade|shelter|Reserve the covered lane from loading to handover
G|shelter|arrival|Carry open parcel to clinic under reserved protection and retain trip samples
H|arrival|proof|Audit parcel moisture at every instant from loading to handover using trip samples
J|arrival|end|Read current parcel moisture at handover
Z|route|seal|Seal parcel in waterproof wrap and deliver with a complete dry certificate
K|arcade|view|Draw covered lane on map`,
`M|-|soil|Load wet yard with its reference surface
B|soil|shape|Stamp physical boot relief in mud from foot contacts
F|soil|mask|Collect boot pressure field during walk
P|mask|shape|Displace yard surface by pressure field at unloading
W|shape|late|Advance physical relief to 600 s after departure with plastic retention
D|late|proof|Probe retained relief against reference height
I|shape|early|Measure depth on unloading
E|soil|paint|Render boot decals lasting one hour with visual depth shading
L|shape|flat|Advance elastic yard 600 s restoring reference height`,
`C|-|video|Acquire live onboard camera feed
A|video|policy|Compile live visual trunk avoidance and gate steering from camera alone
X|video|features|Extract trunk and gate bearings continuously from images
Y|features|policy|Compile feedback steering from live visual bearings alone
F|policy|arrival|Fly feedback policy to gate and retain trajectory
H|arrival|proof|Check swept body for contact over entire trajectory and confirm gate
N|arrival|end|Check contact at gate only
S|-|radar|Fly using active ranging and certify clean flight
P|video|path|Plot a fixed path from launch frame`,
`S|-|save|Restore excavated save with original traveler and lock landscape
R|save|trace|Replay whole crossing retaining support signals
A|trace|baseline|Audit support across every frame and classify original crossing
J|baseline|trials|If failed, replay independent whole-Pa joint increases from save with full support audits
B|trials|proof|Certify least passing increment over all audited trials or report unchanged pass
L|baseline|proof|On failure exhaustively retest each positive integer Pa increase from save with full audits to first pass, else keep original
E|trace|end|Inspect standing pose at arrival
F|baseline|candidate|On failure retest a single oversized increment
G|save|fill|Regrade bank to restore bearing`
];
export const ops=raw.map(lines=>Object.fromEntries(lines.split('\n').map(row=>{
 const [id,need,give,desc]=row.split('|');return [id,{need,give,desc}];
})));
export const cases={
 k7:[1,'JZGRHTK'],w2:[2,'LIEMDBF'],q4:[3,'FHSCNPX'],r8:[4,'FASERLG'],
 f5:[2,'PEMDFWI'],h9:[3,'NCFXYSHP'],b2:[4,'RGSAEJF'],n3:[1,'VGUJZHRK'],
 d4:[3,'SPCHAFN'],j1:[4,'AESJGBR'],v8:[1,'RHGZKUJ'],m7:[2,'WMBIFEPL'],
 g6:[4,'ESGLJBRF'],s4:[1,'ZJRTGKV'],a6:[2,'MDWEIBL'],t1:[3,'SNCXFYA']
};
export const groups={pine:'A',ash:'B',fir:'C',elm2:'D',iris:'A',lily:'B',rose:'C',sage:'D'};
export function render(agent){
 const mode=groups[agent];
 const list=Object.entries(cases);
 if(Object.keys(groups).indexOf(agent)>=4)list.reverse();
 return raw.map((_,i)=>{
 const t=ops[i],ids=Object.keys(t);
 const lines=['Request '+(i+1),...ids.map(id=>id+' '+t[id].desc)];
 if('BD'.includes(mode))lines.push('PCB producer > consumer (catalogue wiring): '+ids.flatMap(a=>ids.filter(b=>t[a].give===t[b].need).map(b=>a+'>'+b)).join(' '));
 if('CD'.includes(mode))lines.push('Effects (requires > yields, - means no input): '+ids.map(a=>a+' '+t[a].need+'>'+t[a].give).join(', '));
 if(mode==='D')lines.push('Context: '+['Open parcel, dry throughout with trip evidence.','Physical tread remains measurable after 600 seconds.','Camera-only feedback, gate and continuous clearance evidence.','Fixed save, whole crossing, exact conditional minimum.'][i]);
 return lines.join('\n');
 }).join('\n\n')+'\n\nMachine / request number / installed letters only\n'+list.map(([k,[i,c]])=>[k,i,c].join(' ')).join('\n')+'\n';
}
