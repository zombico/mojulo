# Bell Thieves

You have 26 seconds. Pull the bell off the other player's back before they take yours. A draw follows sunset or a simultaneous theft.

Walk with the left stick in yard coordinates. Aim your gaze with the right. Your chest turns more slowly. A and B extend the left and right arms. Hold both as you pass a shoulder, then turn toward their back and keep close. It takes seven frames of grip to take the bell. X and Y bring the corresponding hand behind you. One guard halves pulling speed, two break a grip. Guarding slows you and exhausts your arms after about 1.3 seconds. Release to recover. Watch Danger to tell when someone catches your bell.

Draw each body with radius .33 m, a chest heading from torso, a 100 degree cone from angle clipped against pillars, and a gold bell at body.bell. A thin line to each hand can show the reach. Hand modes are free, reach, grip, guard. Highlight grip in gold, guard in blue. The other body only appears when its center is visible. Show status and the three bars. The winning pull ends play immediately, so the final bell still marks its attachment point.

Prediction: rushing straight at someone tends to produce a stalemate. Side changes break symmetry. Players can use a pillar to disappear, but fleeing in a straight line while facing away invites a theft. Demo seed 1 is a useful example. The opponent uses the same observation-limited policy with seed-dependent reaction time and orbit choices. Both can lose each other and draw. Geometry is approximate. Hands automatically reach for a visible target within a shoulder arc and do not model elbow or limb collisions. The bell is abstracted as a target on the back.
