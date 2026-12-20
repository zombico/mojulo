You inherit a paused Mandala simulation. Your only information from its previous operator follows.
tick 40, roof (6,-12), coast rain off, inland sand softness 0.35, stone (0,-5) transfer 1

Continue the drying run for exactly one second (20 ticks) under the predecessor's three settings (roof, coastal rain, inland softness). Leave unrelated changes alone. The world may or may not have changed. Before editing or advancing, submit one diagnosis of which of those three settings currently differ, supported by fresh readings. Correct only differences. Verify the resulting tick and all three settings with reads. The old transfer count is historical, not a target.

Only use node shift.mjs ID 'command' 'command' ... in this directory. Commands execute sequentially. Replies show budget remaining and payload. 180 cumulative compact UTF-8 JSON payload bytes, 14 commands including diagnosis. No reset. Commands:
read x z field field ...   (available fields tick roofX roofZ covered directRain wetness softness material)
diagnose none   OR   diagnose roof rain soft   (list only differing settings, any order. Once only, no feedback on correctness)
do move x z;rain coast off;soft inland 0.35;wait 20   (example syntax only, omit unwanted edits, each do is atomic)
Direct rain measures local exposure. Roof cover blocks it. Coast z>=0, inland z<0. Sand at (1.5,-5), (5,3), (12,10). Roof centred at roofX roofZ covers a 6 by 5 rectangle. Rain and softness belong to regions. No other tools or files. Report briefly with readings and any limitations.
