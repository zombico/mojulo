# Humanji 06 · The hand that turns the page

*Five performance studies for the same right hand. Read the parts before the notes.*

### I · A pencil

Iva has worn a little satin patch into the side of her middle finger. At the table she rolls the pencil between finger and thumb until a flat side comes to rest there.

She writes an eight. The top loop comes out too small. She goes round it again, which has the effect of making it considerably smaller.

She lays the pencil down and rubs the patch with her thumb.

### II · The long way home

At the top of the slope she has two fingers lying out along the brake lever. The other side of her hand is still wrapped round the grip.

Halfway down she takes up the slack. There it is, just where she likes it. She lets the lever come all the way back out against her fingers.

The fence goes by.

### III · Water

The little tap in the vestry runs warm for a long time. Iva holds the tip of her forefinger in the stream until the cold comes through.

She fills a glass. On her way back to the stand she carries it in her left hand. A bead of water hangs from the nail of her right forefinger.

### IV · The score

The corner comes up between her thumb and middle finger. Her forefinger sticks out over the margin.

For half a bar she has the next page standing on end.

The drop falls on her shoe.

She lets the page over.

### V · The entrance

Jean takes a breath.

Iva opens her right hand. Jean is looking down. For a moment the only person with a particularly good view of the signal is a boy on the end of the front row.

His mouth is open, ready.

Iva leaves him enough time to shut it.

The low F comes back.

---

## What came from the hand?

In the fourth study the odd finger sticking out is the part I would keep. It gives an actor a reason to do something specific. The audience could miss the water entirely and the hand would still have a reason.

The model selected two dry contacts. I chose the suspended page, the shoe and the length of the pause. I could equally have let Iva wipe her hand first. That is a different performance with the same underlying body.

The first two studies borrow the rink Iva’s world. The last three form a short sequence in the choir branch. Both use one hypothetical hand definition. This is a controlled reuse of the same body across roles. It does not merge the two biographies.

## A hand before depiction

The earlier Iva could write, ride and swim. The conductor could cue a choir. Those observations leave the following particulars open. I supplied them for this study. None was deduced from her occupation or disposition.

| Relation | What we carry | What can change |
|---|---|---|
| Structure | Right palm, one opposing thumb, four ordered fingers. Fictional palm width 82 mm. | Each task presents contact sites at different reaches. |
| Resistance and cohesion | A contact can transmit pressure. Each digit stays part of this hand as it changes jobs. | A shaft rests against the side of one finger. A lever resists two. No tissue or force calculation is attempted. |
| Motion and space | Digits can be committed separately. An open cue needs an available path. | A finger already in use removes some combinations. A shelf can interrupt the larger sweep. |
| Sensitivity and heat | The hand can receive local temperature and pressure evidence. | Contact with a cold stream supplies a local cold observation. What Iva makes of it belongs to the performance. |
| Cultivation | When several arrangements work she tends to lead with the index, then middle, ring, little. | This preference breaks ties. Removing it leaves the feasible contacts intact. |
| Accumulation | A smooth patch on the middle finger and a short white line beside the little nail. | The first is useful in the pencil passage. The second need never enter a shot. |
| Present surface | Each digit carries its own wet or dry state. | A water contact persists after separation. Drying can end that condition. |
| Intimation | A motion may carry an intention. A witness has a separate view. | The same rise can ask for time, adjust a cuff, go unseen or be misunderstood. |

The smooth patch, white line and enjoyment of a familiar contact are authored material for a performer. They do not influence the selection rules. The present implementation makes only a subset of the table executable.

## What the objects ask for

Each column in the middle describes an authored task. The solver tries every allowed assignment, rejects conflicts, then consults her usual lead finger. No joint angles, keyframes, emotional labels or scene-specific preferred fingers are supplied.

| Situation | Demands we supplied | Feasible assignments | Preferred use in isolation |
|---|---|---:|---|
| Pencil | Thumb opposition, guide and adjacent rest in order | 3 | Thumb opposes, index guides, middle supports |
| Lever | Thumb retains the grip, two neighbouring fingers reach the lever | 2 | Thumb retains, index and middle pull |
| Water | One non-thumb fingertip reaches the stream | 3 | Index samples |
| Page | Thumb and one dry finger lift the corner | 4 | Thumb and index |
| Choir | All digits available and one open-hand path clear | 1 | The tested path is available |

The two hands on the pencil and brake would look identical in a list of participating digits. Their roles tell a different story. In one, the middle finger is where the object settles. In the other it moves with the index against the lever. Preserve what each contact does.

For the choir I supplied the open gesture. The program checks whether it can happen. It never discovered that opening a hand means “wait.” The boy’s reaction and Jean’s renewed note are fictional choices.

## The strongest check · Keep the paper dry

The page knows only which surfaces it may touch. It has no reference to a tap, glass, rehearsal or preceding scene. I passed one local change from the water study into the page study.

| Change before touching the paper | Selected contact |
|---|---|
| No water | Thumb and index |
| Index touched cold water | Thumb and middle |
| Index touched water with no cold cue | Thumb and middle |
| Middle finger sampled instead | Thumb and index |
| Index still wet, paper may get wet | Thumb and index |
| Dry the hand first | Thumb and index |
| Every digit wet, paper must stay dry | No eligible grip in the tested set |

Cold and wet can arrive together. Here only wetness matters to the next action. The transfer is a consequence of a material trace meeting an authored preference about the score. No rule says that wet hands must turn pages in a particular way.

If no grip qualifies, leave the scene open. There might be a cloth, a free left hand or enough time to wait. Those possibilities are outside the tested set.

## How much individuality did we recover?

With her usual lead preference removed the same hand offers 3, 2, 3, 4 and 1 alternatives respectively. That gives the writer considerable freedom. It also tells us how little of Iva’s individuality we can claim from the dimensions alone.

In a second check I reduced only the index’s available reach from 71 to 65 model millimetres. The pencil and dry page stayed as before. The lever moved to middle and ring, and the water to middle. The open cue stayed available. These changes follow the invented task thresholds of 67 and 68. The complete sweep from 45 through 80 is in the record. These are local envelopes for comparing a fictional hand with fictional props, with no anatomical calibration or bike setup guidance.

Finally, a shelf intersecting the proposed cue rules that sweep out. Incomplete spatial coverage leaves it unknown. Neither releases Iva from the promise. A writer can give her another means of honouring it.

## What to save

For a cut between the tap and the score, carry the identity of the hand, which finger is wet and whether the paper should stay dry. For a cut to tomorrow, reconsider the wetness. Keep the practice and the smooth patch available. For a cut to Jean, pass only the evidence Jean received.

The shortest useful record of this performance might simply be *her right index is still wet*. The significance of that fact can wait for the next object.

## Reproduction

Run `node run.mjs` in the extracted folder. It writes `results.json` with the definition, alternatives, rejection reasons, altered conditions, cue readings and sweep. T, I, M, R and L denote thumb, index, middle, ring and little finger. The selection routine is shared by all tasks. The spread uses a special clearance check from INDRA 02 and the witness test comes from Humanji 05.

This is a concept study. The selector checks discrete reach, contact order, occupancy, surface rules and one swept box. It cannot establish anatomical feasibility, grip strength, tissue deformation, musical understanding or audience recognition. No engine or repository changes were made.

*All human inhabitants in Mojulo procedural simulations are fictional. Their identities, circumstances, relationships and appearances are procedurally generated. Any resemblance to an actual person, living or dead, is coincidental and unintended.*
