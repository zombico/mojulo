### The hero's gait fitted to its body

- **A game's hero runs, walks and sprints at strides measured on its own body.** Until now a hero on the animation
  library played its run as if each cycle covered 3.3 m and its walk 2 m, whatever its legs. On a heroine the library's
  jog covers nearly 5 m a cycle and its walk a little over 1, so her planted foot slid back under the run by nearly half
  her speed and skated forward on the walk.
  - The stride is now read off the clip on the hero's rig (`clipTravel`, as foes have been fitted), after the figure is
    built: `playerWorld({ fit: true })` asks for it as `rule.gaitFit`, and a gameworld's levels ask it of every hero.
  - A hero's `reach` (its long stride) still widens the run and the sprint.
  - A world that does not ask is unchanged.
- **A fitted hero's feet stand on the ground under them** (`body.plant`, which `fit` asks for; the view only,
  `scene/channels/controllable/foot-plant.js`). The rule stands the body on the ground under its middle, so on a slope
  one foot used to hang in the air and the other sink into the hill.
  - Each foot is lifted or lowered to the ground under it, and the hips let down as far as the lower foot needs.
  - Each leg bends to reach: its thigh and shin keep their lengths, and its knee stays where the clip bent it.
  - Ground more than a third of the hips' height away is a ledge or a hole, and the feet are held at that limit.
  - In the air, or in a tumble, the legs ease back to the clip's own.
  - Nothing reaches the rule or the recipe, and a page whose bodies do not ask carries none of it.
- **Gates.**
  - **Machine:**
    - A fitted heroine's run, walk and sprint strides match what the clips cover on her legs to within a hundredth.
      Before, the run's planted foot slid back by more than a third of her pace.
    - Every page of the Fable's levels asks for the fit.
    - The leg reach keeps the thigh and shin lengths and puts the ankle on its target.
    - In Chrome, the heroine standing on a 20° ramp, across it and up it, keeps her ankles within a centimetre and a
      half of their height on level ground and her toes on the ground. Unplanted, one foot was more than five
      centimetres off its ground.
    - `test:changed` passes.
  - **Eyes:** the person plays her run, walk and sprint, side on and on a slope. Not claimed here.
