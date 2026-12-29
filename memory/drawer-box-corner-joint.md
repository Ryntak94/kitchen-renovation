---
name: drawer-box-corner-joint
description: Drawer boxes are locking rabbets at all four corners, in the rabbet-and-dado form; Ryan specified the joint 2026-12-28
metadata:
  type: project
---

Ryan specified **locking rabbet** drawer-box corners on 2026-12-28. Until then
the corners of the 13 boxes were the one joint in the plan nobody had named —
the cut list sized the front/back to fit between the sides and said nothing
about how they met.

Built as the **rabbet-and-dado form**, which was my call, not his: a 1/4" x 1/4"
dado across the inner face of each side near each end, and the front/back
rabbeted at that end on its **outer** face down to a 1/4" tongue. The textbook
alternative — slot plowed into the END of the front, outer tongue wrapping the
side — was rejected in writing (1/4" cut into 1/2" ply end grain, three
settings, ~1/8" outer tongue). **Flipping to it changes no part sizes**, so he
can still flip it. See Build notes → "The drawer boxes" for the argument.

What moved: front/back length only, `(interior) + 2 x drawerJointDepth`, so
+1/4" per end on 26 parts. Sides, bottoms, box width/height/depth, the 42 mm
clearance and the 33-sheet count are all untouched; hours 190 → 194.

Two constants in `defaults.mjs`: `drawerJointTongue` (= dado width, set by the
cutter) and `drawerJointDepth`. The dado's *width* is cutter-set and the tongue
is rabbeted to fit, but its *position* comes off a calipered sheet — the lip is
the leftover, and a nominal 1/2" fence setting on a 15/32" sheet leaves the
drawer front proud of the side.

Related: [[drawer-front-fixing]], [[carcass-joinery-dados-dropped]],
[[ryan-reaches-for-existing-shop-idioms]].
