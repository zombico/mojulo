# Mojulo Visit · 4.0 experimental

Carry an editable, offline HTML game and one visit together. This stand-alone prototype has no dependencies. It needs a self-contained page whose inline scripts come last. Use JSON data from trusted games only. HTML contains executable code.

In your game script, after initial setup, register once with synchronous callbacks. Adapt this outline to your game. On a new game, register does not call your callbacks.

```js
MojuloVisit.register({
  id:'my-game', version:1,
  pause(){ /* freeze time and show controls */ },
  capture(){ return {clock:elapsed, rules:{speed}, state:{player,score}} },
  restore(v){ elapsed=v.clock; speed=v.rules.speed; ({player,score}=v.state) }
})
```

Then run `python3 kit/pack.py edited.html ready/index.html`. This inserts the library before the first script. The result needs no other files. Register adds a visible Save visit button with id handoff or wires your own #handoff button if it exists. Press it to pause and download a new complete page. An exported page is already packed. Edit it directly for a revision. Keep version and id compatible.

On a saved page register calls restore(visit), then pause(), and returns true. Restore the game’s own state and view before letting it run. Choose what matters for subsequent play, including history, timing, references, random generator state, mode and rules as needed. A visit contains a nonnegative numeric clock, a rules object and a state value. Additional fields are fine. Use plain finite JSON throughout. Convert sets, functions, missing values, nonfinite numbers and object references yourself. Visit does not infer game meaning or preserve object identity.

MojuloVisit.snapshot() returns a detached current visit. MojuloVisit.exportHTML() pauses and returns a complete page as text. MojuloVisit.download() triggers a download. MojuloVisit.generation starts at zero and increments on opening a child file. The library carries a clean pre-game document and inline game scripts. Rebuild dynamic UI from your data. This is an experimental browser format separate from native Studio saves.
