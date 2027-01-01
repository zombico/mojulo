Your local Game Studio research CLI works on one editable concept book. No graphics, external calls or export. Read this page free. Send one JSON object on stdin to ./call per request. Six requests total including errors, 24 player inputs per trial. You choose the design, how to spend calls and what to test.

Operations
- {"op":"draft","book":BOOK} creates revision 1 and returns the Cube, concerns and controls. Optional trials on draft or revise.
- {"op":"play","trials":[{"at":"locationID","keys":"..."}]} runs 1-12 input sequences from the start. No AI in play.
- {"op":"revise","set":{...}} replaces supplied top-level book fields only. Supply complete changed fields. Failed validation or trials leave the saved book untouched.
- {"op":"read"} reopens the latest source. Edits persist. {"op":"keep","note":"...","trials":[...]} freezes that source and saves replay cases with your note. Read and play still work. Leave a short handoff explaining controls, intention, evidence and limits.

BOOK is {"title":"...","promise":"...","from":"genreID","locations":{"locationID":{...}},"rules":RULES}. Genre is a study. Title and promise are text. Locations are 1-8 named playable circumstances. Pick a method.

Custom rules use the 4.0 interpreter. RULES is {"actions":"...","initial":{...},"next":{...},"see":["..."],"win":EXPR,"lose":EXPR}. Use 2-8 distinct single letters or dots. Built-ins action (zero-based index into actions) and turn (first input is turn 1). Declare up to 28 named numbers or booleans in initial. Names up to 32 characters start with a letter, then letters, digits or underscores. Reserved action, turn, victory, defeat. Each location supplies initial overrides or {}. Each next expression updates an existing variable from the same OLD state plus current input. Omitted variables hold. After updating, evaluate boolean win and lose on the NEW state. Both true is invalid. Trace shows see fields from start through termination. A short unfinished sequence is open. At 24 inputs it times out.
EXPR is a variable name string, number, boolean, ["if",condition,yes,no], ["not",condition] or [op,a,b] with binary + - * / min max pow, numeric < <= > >=, boolean and or. No string literals, equality, modulo or implicit arithmetic on booleans. At most 256 nodes and depth 16 across next.

Optional existing sword exercise only if it fits your idea. RULES is the string "sword". Each location supplies {"duration":seconds 0.4-2,"topple":boolean,"stagger":seconds >0 to 2,"lead":0-60 frames or "start"}. One opponent with a repeating strike. Inputs G guard, F attack, . wait at 100 ms intervals. Short sequences pad with waits. Trace timestamps are 60 Hz frames. Signal is the warning within lead frames of expected contact. An ordinary hit ends the exercise, a counter while the opponent is open after a parry earns a riposte. Damage can defeat you.

Optional top-level feedback maps an ending to a seeded VFX id, e.g. {"win":"moment.sparks"}. These are effect instructions only. Custom endings win/loss/timeout. Sword endings riposte/ordinary/defeat/timeout. It is fine to omit effects. Prose, a suggested study or a visual request cannot establish execution.
