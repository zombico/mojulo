// Experiment design. Tolerances are lesson goals relative to the saved ruler results.
export const goals={
  swing:[.005,'s','Mean crossing gap'],
  star:[.5,'°','Mean crossing gap'],
  flight:[.05,'m','Vertical displacement'],
  calculus:[.01,'area','Signed area'],
  hydro:[10,'m³','Change in storage'],
  breath:[.05,'model units','Change in stores'],
  shadow:[.05,'°','Capture width'],
  slit:[.12,'scene units','Central band width']
}
export const plan={
  version:'price-of-precision/1',width:1440,rows:[48,96,144],budget:8,
  // Eight pilot origins and 32 distinct withheld origins in one pixel.
  pilot:Array.from({length:8},(_,i)=>(i+.5)/8-.5),
  withheld:Array.from({length:32},(_,i)=>(i+.5)/32-.5),
  multipliers:[.25,.5,1,2,4],
  training:0,trial:1,flat:['star',2]
}
// Every instrument receives a base raster. Extra blocks cost one page per 48 rows.
// Policy choices before testing:
// uniform = 96 rows each (round robin for other budgets)
// appearance = minimise average squared normalised vertical sample error
// transfer = minimise expected misses on setting zero, then apply to setting one
// local = minimise expected misses on setting one using eight pilot offsets
// Each planner uses eight pilot offsets per tier. Break equal miss totals with
// summed tolerance-normalised errors capped at 1. Evaluate on setting one's 32 new offsets.
// Reference ceiling = optimise after observing the withheld offsets. Never deploy it.
