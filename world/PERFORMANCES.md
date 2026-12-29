# One Character, Many Performances

Open **Character Creator → Performances** in Studio or a playable HTML copy. Choose a clip, give the take a unique ID and approve it. Scrub the joint preview, select a new shot and use **Cut at this frame**. The camera and finish can change even while a pose holds. The approved name, body, wardrobe, practice and acting stay fixed. Play and edit the resident as usual. Approve a new take to capture a later version.

Approving or recutting updates the save’s author revision. Neither spends a turn or adds practice. Use **Save playable HTML** to carry the changes out of the offline player.

## Review Neri at Fort

Switch between **sentinel** and **departure** in the Take menu. Both preserve Neri at the same revision. The sentinel take runs 572 frames at 24 fps. Compare frames 156 and 157. The cut changes from wide maquette to cel portrait. Both read pose 156. The screening lets you inspect another view, restore the cut, save the world or download the Animation Studio order.

This example assumes you have the Neri checkpoint and the original screening renderer. Use your own filenames and fresh save names with Node 24 and the installed runtime.

```sh
mojulo-world --studio fort import Neri-E03B.json
mojulo-world --studio fort perform sentinel 157
mojulo-world --studio fort order2d sentinel sentinel.json
mojulo-world --studio fort export playable.html
mojulo-world --studio fort screening sentinel,departure The-Right-to-Inhabit.html review.html
mojulo-world --studio back import review.html
```

Pass one take ID or a comma-separated list to review up to 18,000 frames within a 16 MiB file. The last two commands use the optional WebGL 2 screening. Building it requires the matching renderer file, The-Right-to-Inhabit.html in this example. The exporter checks the file digest before embedding the renderer. Viewing a finished screening works offline without the original. Both HTML exports contain the full checkpoint including character history. Share them with that in mind.

The 2D order supplies the existing Animation Studio planner with a cast reference, revision, rig clips, acting, cues and shots. Keep the checkpoint alongside the order to resolve the approved resident. The order contains no rendered frames or audio files.

## Author a sequence

For the `prime_world` tool, inspect the save first. Use its current tick and author revision outside the change and the resident’s reference and revision inside. This example assumes a newly assigned resident. The CLI accepts the same tick, revision and change fields through `character -` on standard input.

```json
{
  "op": "character", "ref": "harbour", "tick": 0, "revision": 1,
  "change": {
    "op": "approve", "ref": "actor-1", "revision": 0,
    "take": {
      "id": "watch", "fps": 24,
      "clips": [{"clip":"reach","frames":48,"step":2},{"clip":"pair15","frames":96}],
      "acting": [{"frame":0},{"frame":16,"mouth":0.8,"target":[5,3]},{"frame":18,"mouth":0}],
      "cues": [{"kind":"voice","ref":"word.wav","start":12,"end":23}],
      "shots": [{"start":0,"camera":"wide","yaw":-15,"to":40,"rigRegister":"cel"}]
    }
  }
}
```

Read a frame with `{"op":"performance","ref":"harbour","id":"watch","frame":17}`. In JavaScript use `world.performance('watch',17)`. For a recut, submit a new character change with the updated outer revision. Supply the complete replacement shot list.

```json
{"op":"recut","ref":"actor-1","revision":0,"id":"watch","shots":[
  {"start":0,"camera":"wide","yaw":-15,"rigRegister":"cel"},
  {"start":17,"camera":"portrait","yaw":30,"to":0,"rigRegister":"world"}
]}
```

- Choose from `brace`, `reach`, `pair15`, `wait03`, `spiral`, `squat` and `first`. Clips run consecutively. A step of 1, 2 or 3 holds a pose and its acting for that many frames. Shots and sound keep running on the take clock.
- Start the first shot and any acting track at frame zero. Acting keys update blink, mouth, brow or gaze target. Camera yaw and optional end yaw are in degrees.
- Voice and sound cues include their start frame and exclude their end frame. Select local files with matching names in the screening. Use distinct names for simultaneous sounds. Files stay on the device.
- Each save holds up to 16 takes within 384 KiB. A take can last up to two minutes at 1–60 fps. Keep a checkpoint before approving a new cut if you want to retain both shot lists.
