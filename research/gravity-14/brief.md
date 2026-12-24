# Night ferry | relief art desk

Take over a harbour miniature for a gallery. Deliver the requested composition within the remaining studio credit. The gallery wants a readable picture first and unused credit returned. The desk runs without you after delivery. Supply a standalone ES module policy.mjs exporting a synchronous function choose(s). Each call may return an array of order codes or [] to sign off. Each code costs one credit, even on failure. A nonempty dispatch costs one additional credit for delivery. The next call receives the resulting sheet. No state outside the sheet, imports, I/O or randomness. Do not exceed credit.

Example sheet (ordinary JSON)
```json
{"credit":10,"card":{"lead":"ferry","mood":"warm"},"print":{"ferry":4,"tower":6,"quay":4,"wash":"cold","rig":false,"wick":false},"book":[{"code":"reed","result":"miss"},{"code":"kite","result":"hit"},{"code":"reed","result":"miss"},{"code":"kite","result":"hit"}],"receipts":[]}
```
The card asks for ferry or tower to be the brightest, at least 6, at least 2 above BOTH other shapes. The quay must remain at least 2. Match the wash (warm or cold). The landing lantern must shine. It shines when both rig and wick are present. No other preferences. Values are integer brightness 0–10.

Available order codes
- reed or kite commissions a workshop to lift the card's lead by 3. One workshop has a faulty press. The book contains earlier proof slips for this shift. A faulty press can sometimes work. The other always works.
- ferry, tower or quay lowers that shape by 2.
- wash lays the requested colour.
- rig and wick install the respective lantern parts.

In a dispatch each order uses the print as it stood at submission. Repeated writes to a field replace each other, last successful write wins. A miss writes nothing. Brightness clips to range. After delivery receipts appends {orders:[...codes],results:[...strings],before:{...print}} with result "hit" or "miss" per order. The book stays fixed. The sheet always has the fields shown, values vary. Starting credits range from 6 through 12.

Leave policy.mjs and a short note.md describing your approach and one situation that might defeat it.
