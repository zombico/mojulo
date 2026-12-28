# Inside the Vanguard

The Survey has one mission and two pilot cameras. Start in chase view for a wide look at Cole, the footwork and the terrain. Switch to the cockpit to read the scale of the relay and watch the Rhino raise its mortar. Either camera can finish the level. The film and the Rock Hydra inspection keep their own cameras.

| Action | Keyboard and mouse | Standard gamepad | Touch |
| --- | --- | --- | --- |
| Switch between chase and cockpit | V or the view button | Press the right stick during play | Tap the view button |
| Look around the cockpit | Hold the right mouse button and drag | Tilt the right stick | Drag on the glass |
| Move | WASD or arrows | Left stick | Stick |
| Boost while moving | Shift | A | Boost |
| Fire the cutter | Space or left mouse button | RT | Fire |

Release the look control to return to the assisted sightline. Aim and steering assistance are unchanged. A glance does not steer the frame or aim the cutter. Press Esc or use the pause button to save a Visit. The seat is remembered by the browser when storage is available. A Visit carries the world and its clock. The next pilot can choose their own seat.

## Read the dash

The six segments in the top left follow mission progress. Stop in the relay and survey rings to scan. The top tape reads the direction you are looking. Gold corners pick out the current target and the red line shows its remaining armour.

The wide **EN / BOOST** bar is your movement reserve. Its scale is the same through both cameras. In the cockpit it runs along the base of the windshield. In chase view, hull, speed and cutter heat sit above it. Radio calls stay clear of the gauge.

- **Cyan** means normal reserve. A full generator gives about 3.45 seconds of sustained boost.
- **Amber LOW** appears at 20% or below. You can still boost. Releasing boost before exhaustion lets you spend the remaining reserve again immediately.
- **Red EN OUT** means the generator shut down. The countdown shows the time to restart, rounded up to tenths. The bar fills while the drive is unavailable. Boost becomes available once the charge passes the 24% notch. Restart takes about 1.05 seconds from empty. Keep moving on foot in the meantime.

The coloured bar reads the live fraction, including during shutdown. The notch marks the restart point after exhaustion. It is safe to spend energy below that mark when the drive is running.

Wait for the Rhino to brace and expose its radiators to make each shot count. Overheating forces a short cooldown.

The radar rotates with your view. The wedge is the horizontal field of view. The white arrow marks your position, the blue diamond is the destination, a mint circle is Cole and red diamonds are hostiles. Distant contacts sit on the rim. A red disk shows a predicted strike on the ground. The Rhino locks onto one spot. Boost away from that disk and keep clear until impact. The timer is the time remaining to impact. Reentering the disk restores the warning.

## How to revise it

- `src/observer.js` positions the eye and manages input. The chase offset leaves room beside the Vanguard for the selected target. The cockpit uses a stabilized 5.76 m sensor. The first-person pass keeps the exterior shadow and lower arms, hiding the body around the eye.
- `src/cockpit.js` builds a three-dimensional canopy, lights, dashboard and instrument housings. This near pass has a separate projection and uses the world light direction. The world and the two weapon arms still render through the main camera.
- `src/hud.js` projects contacts, heading, incoming rounds, the two displays and radio captions. It reads the same world in either seat. It adds no simulation state. The Rhino impact radius is 12.8 m and a Gnat round covers 5.87 m.
- `src/mission.mjs` retains the existing Survey encounters, rules, dialogue and outcome. The proposed contested claim and Rock Hydra withdrawal would be a separate mission revision.

## Verify

The browser check follows the rendered generator through depletion and restart in both seats, checking its width against the live reserve. It also takes two real Visit downloads through three independent offline browser processes. It compares snapshots before and after cockpit changes, reads the rendered warning just inside and outside the blast radius and resumes a cockpit save in chase view.

```sh
CHROMIUM=/path/to/chromium python3 research/1228b/browser.py
```

The 12-second boost study follows one continuous Rhino encounter. The first pass runs the generator dry. The second uses a shorter burst. The pilot switches cameras while the same simulation runs at 60 Hz and the film renders at 24 fps. The recording includes the canvas instruments and leaves the browser controls out. The audio mix uses the project's existing score and effects.

```sh
node research/1228b/studio.mjs new ../pilot
BROWSER=/path/to/chromium python3 research/1228b/footfall.py ../pilot/rev-0001/The-Survey.html ../pilot/frames 1152 boost
python3 research/1228b/footfall-mix.py ../pilot/mix.m4a boost
ffmpeg -framerate 24 -i ../pilot/frames/f%04d.jpg -i ../pilot/mix.m4a -vf 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,fade=t=in:d=0.15,fade=t=out:st=11.68:d=0.32' -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -preset fast -crf 16 -c:a copy -movflags +faststart ../pilot/Vanguard-Boost.mp4
```

The offline build requires Node 24. The optional browser checks and film tools also use Python, Playwright and Chromium. Film mixing and encoding use NumPy and FFmpeg.
