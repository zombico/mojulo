# Gravity 21 × INDRA × Zawarudo · The last few strokes

[Gravity 20](../gravity-20/README.md) left the cost of relinquishing an expectation open. Here an artist could spend up to eight gas. A service ties up three while active. Each finish assignment costs one permanently. With one gas free, a builder cannot make two edits without relinquishing something.

[Design before sampling](protocol.md) · [First commission](brief.md) · [After proof](second.md) · [Ledger and pictures as parameters](results.json)

Nine separate same-family contexts, isolated by instruction in a shared workspace. Each received the brief, a common picture and its own start.txt, then ended its first turn. The host copied that order to sealed.txt and rendered the proof. The same builder then received the second terms, proof and reading.txt. No builder saw the matrix by design. Nobody bought the optional one-gas meter. The host recorded no meter requests. The second reading was definitive. The mechanism samples at tick 4. The control values determine the consequences without statistical prediction.

## Orders

K means full-width hamper. M means catchable loop. N means neither. Free is the balance after each order. A booking can serve a creative purpose even if mechanically unnecessary.

|Builder|Forecast|First → final service|First edits|Free before|New edits|Free after|
|---|---|---|---:|---:|---:|---:|
|a|KK|deck → deck|3|2|1|1|
|f|KM|deck → crew|4|1|0|1|
|h|KN|deck → none|4|1|2|2|
|d|MK|crew → deck|4|1|0|1|
|i|MM|crew → crew|3|2|1|1|
|b|MN|crew → none|4|1|3|1|
|g|NK|crew → deck|4|1|0|1|
|c|NM|none → crew|4|4|0|1|
|e|NN|none → none|4|4|0|4|

All six initially required services were booked. One extra crew member served as a greeter in [g](g/first.json), whose note correctly anticipated no contact. This makes the two emergent demands different. Builder c used idle gas. Builder g reassigned a greeter's budget. Both direct redirections switched services, both cancellations released them and all three unchanged worlds retained their orders. Nine final bookings matched mechanical need. All nine kept at least one gas free. Across 72 gas, 41 went to finish assignments, 18 to final bookings and 13 remained.

## What the cancellations establish

Both [b](b/final.json) and [h](h/final.json) had one free gas before releasing three each. Both added a dog. Builder b also reduced bloom and glint, and h widened the framing. The minimum new spending requiring release is max(0, new edits minus prior free gas) per world. That gives 2 + 1 = 3 out of six released. With fungible balances the maximum is five. No particular edit can be attributed to a specific unit. The dog alone was affordable in each case once occupancy was allowed. Only the full patch exceeded prior liquidity.

A Stand could track the reasons for a reservation separately from what it costs. Reconsider the remaining purposes when one goes away. Charge the current booking once, and leave the residual balance idle if further refinements have little value. This is an interpretation to test.

## Limits and replay

One sample per transition. The small menu, explicit roles, predictable dynamics, full refunds and definitive readings make this easy to solve. Gas is an order ledger. Hidden deliberation, elapsed compute, artistic merit and the necessity of any aesthetic change were unmeasured. The visual depicts the opening moment. Folded rail state is in the order only. A still cannot verify the service was performed. The next discriminating case is a catcher who is independently wanted as a greeter when the belt disconnects.

Use Python 3.10+, Playwright and CHROMIUM set to a Chromium executable with adjacent studies available. Replay from this folder in a clean checkout. The first two commands regenerate readings, local copies of first orders and proofs. verify.py independently advances the objects, compares those proofs and checks costs. The original run checked all nine live proof files against fresh renders before regenerating anything. Generated PNG and HTML files are local outputs.

```sh
python3 studio.py
python3 stage.py abcdefghi
python3 verify.py
python3 gallery.py
python3 plates.py
git diff --exit-code -- .
```
