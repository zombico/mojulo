# Ember Pass

Play Ember against Glacier. Select a red patrol piece, then its destination. Move once per turn. Your Beacon (king) stays put at C1. Leave yourself a way to defend it while you attack C5.

- A Ram (rook) moves one or two squares horizontally or vertically. It can capture by landing on an enemy and cannot jump.
- A Scout (pawn) steps one square in any direction. It can capture only diagonally.
- Checkmate the enemy Beacon. A stalemate is a draw. The game also limits repetition, quiet play and total turns.

## Why this crossing

The missing squares at A3 and E3 narrow the ridge to three routes. The two forward Scouts start within striking distance, so the first choice is which piece to commit. Two different captures on D3 invite different replies. Sending the Ram draws out Glacier’s Ram. Sending the Scout invites a counterattack on the opposite flank. Keeping the Beacon fixed makes the crossing worth defending even after most of the patrol is gone.

## What the tests showed

The first two versions let the royal piece walk away. Several automated lines ran to 24 moves without a result. With fixed Beacons, all five sampled continuations after a specified opening ended in mate within five to eight moves. Ember won two, Glacier three. These short tests establish tactical possibilities and say little about balance.

One winning line in the final sweep was **D1×D3, D5×D3, C2×D3, B5×B3, D3–D4**. The Scout on D4 threatens C5 diagonally. Glacier has no reply. In contrast, opening B3–B4 let Glacier capture the isolated Scout from B5 and eventually win.

The earlier sweep also tried one invalid index after the move list changed. The final sweep used legal openings throughout. The tabletop format offered no evident place for a custom rules panel or mountain illustrations. The board shape and movement carry the setting. Browser verification is separate from these simulation results.
