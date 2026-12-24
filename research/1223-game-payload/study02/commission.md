# Game Payload 02 / Experimental record

One separate agent session with no inherited conversation. Same underlying model family, shared filesystem, isolation by instruction. No other design candidate was requested. The study director chose the yard, contact-seeking pursuer, speed, ground coordinates and interface. These choices favor movement and evasion. The agent chose mechanics, inputs, success criteria, simulation and demonstration policy. Its initial note and final files are included. The study director provided the display and independent checks. No Mojulo runtime code is required.

## Creative brief as sent

Independent creative experiment. Only use field02 for your files (mkdir -p), no reading other files, history, external sources or tools beyond local shell. You have two analog sticks, four digital buttons, a human-sized body and another body intent on touching yours in a circular stone yard of radius 9m containing three solid pillars. You can move at roughly 4 m/s, turn, exert yourself, and interact physically with the world. The other body perceives, pursues and has finite momentum. Nothing else is assigned. Discover what you want to do with these things and make a compelling interaction. Decide the controls, purpose, consequences and what matters for yourself. Before coding write first.md with initial intuition and alternatives.

## Technical instructions as sent

Then implement your own deterministic playable simulation as plain JS in field02/field.js (no imports, no export, no DOM, no drawing). Expose functions init(seed=1), tick(s,p) mutating at 60Hz where p={lx,ly,rx,ry,a,b,x,y}, axes -1..1 positive right and up, buttons booleans. Provide view(s) returning {hero:{x,y,angle},other:{x,y,angle},pillars:[{x,y,r}],status:string,meters:[{name,value}],marks:[{x,y,r,label}]} in metres y up, angle radians from +x, meters normalized 0..1. You can add fields, tell me how to depict it. I'll make your interface separately. Provide demo(s,frame) returning p that demonstrates your discovery, and notes.md with what to try and concrete predictions. Send me your initial choice once frozen. Keep it compact, aim to finish within 3 minutes.

## Planned checks

Compare identical inputs with either stick muted, both sticks coupled, and action removed. Check replay consistency and outcomes. Also let the policy adapt. Fixed input failures alone cannot establish necessity.

## Reproduce

Run node test.cjs from this folder to regenerate tests.json (Node 24, no packages). The 121 cases include the original layout. Offsets are stored in grid units of 0.15 metres. The agent's seed parameter is inert. Each run lasts at most 1200 ticks. The fixed tape ends after 393 inputs, then supplies neutral input. The live policies call demo each tick. The run-only policy maps the pursuer's perpendicular to movement during brace and rush. The one-stick step policy uses that direction only on the action tick. Both use the original policy's positioning logic. Tests record all contact frames, ring frames and step commands. Frame indices start at zero. The agent's clock displays 393/60 as 6.5 s due to floating-point rounding. Compare exact tick counts.

Run python make.py to rebuild the HTML. Open the included HTML directly to play. Sound is synthesized locally and begins only after enabling it. The model's original source is field.js. The page adds visualization, controller adapters and replay choices.
