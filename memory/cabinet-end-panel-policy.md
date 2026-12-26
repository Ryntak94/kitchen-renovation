---
name: cabinet-end-panel-policy
description: Ryan wants finished end panels at every appliance flank as well as open run ends, and the panel thickness comes out of the cabinet, never the appliance slot.
metadata:
  type: project
---

Decided 2026-12-13, after I argued the appliance flanks did not need panels and he overrode it ("I think we should still do where it butts up against the fridge, oven, and dish washer"). Do not re-litigate — panelled appliance gables are normal fitted-kitchen practice.

**The rule now implemented in `scripts/lib/cutlist.mjs` (`finishedEndPlan` / `endPanelParts`):**

- A cabinet end open to the room (a wall end with no inside corner) gets a panel **to the floor** — kick height + box height — so the toe-kick recess does not wrap around the end. He chose this over a skin over the box only.
- A cabinet end tight against an appliance slot gets a **box-height** panel; the appliance stands on the floor so the kick recess below is behind it.
- **The panel's 3/4" comes out of the cabinet, never out of the opening.** An appliance bay is sized by the appliance — a 36" range in a 35 1/4" slot is the one mistake here that cannot be fixed at install. 9 boxes are cut narrower than their declared width in `data/kitchen.json` and their fronts are redrawn; every appliance slot and both wall-to-wall run lengths come out unchanged, so CT-1 stays 167" and CT-5 stays 25 3/4".
- An end with a gap in front of it needs no panel: a filler is already there in the same stock. This is why B6 (dishwasher) and SUS-1 (fridge) have none.
- **Superseded 2026-12-23: panels come off the same sheet as the boxes now.** There is no prefinished ply on the job, so the separate `ply-0.75-maple-door` material that existed purely because prefinished takes neither paint nor stain is gone; both pools merged into `ply-0.75-maple` and the merge saved a sheet. What replaced that distinction is a **face-orientation rule**, because the 3/4" is **B-2**: a box side points its B face **INWARD** (interiors are unfinished, so that is the surface you see with a door open), an end panel points its B face **OUTWARD** (that is the show face). Same sheet, opposite orientations, and getting one backwards is only discovered at finishing. It is now a sequence step and a build note.
- **Open and gated on paint-vs-stain: a B face under stain.** B allows small repaired knots and patches and promises no grain or colour match. Invisible under paint; the first thing you see under stain or clear, and the end panels are where it would show. If stain wins, price A-1 3/4" and cut the 10 panels (44.6 sq ft, about 2 sheets) from their own stock. Flagged in the `ply-0.75-maple` ask list.

**Two items still open:**

- **SUS-2's panel costs a susan size.** The 3/4" off the 39" leg takes it to 38 1/4, dropping the largest tray that fits from 32" to 28", and the dishwasher covers that leg end completely. I recommended skipping that one panel; he has not answered. Warning fires on the Issues tab.
- **WC2 over the fridge** is 24" deep against 12"-deep neighbours, so 12" x 26" of each of its sides is visible. That is a depth exposure, not an end, so `finishedEndPlan` cannot see it and no panel is cut. Offered, not answered.

See [[kitchen-plan-external-blockers]], [[verify-measurement-arithmetic]].
