---
name: cut-allowance-and-factory-edges
description: "2026-12-24 Ryan put a 1/2\"-per-side cut allowance on every part and took the factory edge off all four sheet edges; both are wired, and the allowance is the largest new line of shop time in the plan."
metadata: 
  node_type: memory
  type: project
  originSessionId: 3512dc3b-7d87-4597-ba8a-c4fc9207520d
  modified: 2026-12-24T15:46:30.175Z
---

**2026-12-24.** He asked for 1/4" first, then corrected to **1/2" on every side of every piece**, plus "cutting off of all factory edges", explicitly including the prototype. Both wired end to end.

**How it is modelled — do not re-architect this.** `STANDARDS.cutAllowance: 0.5`. Finished sizes did not move: every interior, housing, drawer box, slide length and appliance slot is still computed from them. The allowance is a derived ROUGH size, `finished + 2*allowance` on each axis, produced by `roughSize()` / `roughParts()` / `explodeParts()` in `nest.mjs` — one place, so nesting, board feet and the board plan cannot disagree. `groupCutList` emits `roughLength`/`roughWidth` beside `length`/`width`, and the cut-list tables show both columns. Diagrams are drawn at rough; the Cut lists tab is the finished number. Set `cutAllowance: 0` and everything returns to the old plan exactly.

`nestMargin` now comes off **all four** edges (`sheetLength - 2*trim`), not one long + one short. Usable sheet 95 1/2" x 47 1/2". **At zero allowance this costs nothing** — the nest absorbs it and the sheet count does not move, verified. The argument that sold it: on a guillotine layout the far two edges end up as the outside edge of the last part out of each band.

**What it cost.** 29 → 33 sheets (+$396.80); hard maple 87 → 115 bf (+$210); estimate **$11,240.70 → $12,033.53**; hours **170 → 190**, days 47 → 50. New `BUILD_HOURS.trimPerPart: 0.04` (≈2.4 min/part, four saw-cut edges) — 19.2 h on 481 parts, the 4th largest hours line and the newest, so the one most likely to be wrong. Prototype: $608 → $648.80, 17.5 → 18.9 h, and its board order went from one 12-ft 1x8 to three 6-ft 1x8s. No part became oversize; every placement verified inside the four trimmed edges.

**The one real conflict, raised as a warning not silently exempted:** a coped rail end and a sticked stile edge ARE finished faces, so on all 164 frame members the allowance must be spent BEFORE the router table — crosscut rough, rip rough, mill to finished both axes, then cope and stick. Two knock-ons: the board's own surfaced edge is ripped away and can no longer be kept outboard on a stile (that step text was corrected), and rail length is set once by the cope shoulder. Shelf nosings and filler strips are correctly outside this — glued-then-flush-trimmed and scribed respectively.

**Stale things this surfaced and I fixed** — all from the 12-23 session, see [[carcass-joinery-dados-dropped]]:

- The prototype still had **centre-partition build steps** (dado the bottom for it, notch its front corner) after the partition was removed on 12-23. Now guarded on `hasPartition`, read off the parts. Its glue-consumable note still claimed "the only screws are the four holding the partition" — now says no fastener in the carcass at all.
- The **fastener table said every housing is "Glue and clamps. No fastener at all"** — the 12-23 brad reversal never reached it. Now "Glue, plus a brad through the side face into each part's edge". **Still open: how many brads per housing is specced nowhere.** The backs' 4" is the nearest existing number and `bradCount` (447) does not include housing brads.
- **The kitchen has zero partition parts**, so "stopped dados — bottoms, hanging rails, partitions" was wrong everywhere. The row is now built off the parts present. Knock-on I did NOT chase: `notes.mjs` counter-seam guidance still says to land a seam on "the B7/B8 partition at 132-9/16"" and `plannerGaps` offers "land it on a cabinet partition" — there is no partition to land on. Pre-existing, unrelated to this change, worth raising.
- README's prototype section was entirely pre-12-23 (side-by-side drawers, the partition, $554, 12 3/16" boxes, 66.5% yield). Rewritten to the real piece.
- The grain-pinning claim ("1/2" maple 10 sheets at 77% free-rotation vs 9 at 85.5% pinned") no longer reproduces: under the allowance it is 10 sheets at 83.2% either way. Rewritten as history plus the real current reason the pins stay.

**New prototype content, because the piece is where this gets measured:** a `proves` line for the two-pass cut (33 parts, 1.3 h, against 481 and 19 h) and one for the flush bottom meeting the kick line; a build step pair for the rough and finished passes; and the **B-face call, which needed deciding because on this piece the box side IS the finished end** — B face goes INWARD like every kitchen box side, since paint fixes the outside and nothing fixes a raw interior. Consequence logged in `doesNotProve`: the two faces the room sees on the prototype are grade-2 where the kitchen's end panels are grade B, so judge its paint knowing that.

New build note `breaking-down` (notes are now eleven), new `cut allowance` issue scope in `compute.mjs`, new README section "Rough and finished".

**How it looks on a cutting diagram, because he asked and it is not obvious:** each part's rectangle IS the rough size — the margin is inside the rectangle, not drawn as a gap around it — and rough rectangles then butt together with one `kerf` (1/8") between them. So between two *finished* edges there is 1 1/8" of material: each part's own 1/2" plus the kerf. The 1/4" factory trim is the only thing drawn as a band, on all four edges.

**OPEN, offered and not answered:** whether neighbouring parts should **share one 1/2" gutter** instead of each carrying its own. Sharing would give most of the 4 sheets and 28 bf back; what it gives up is the property the current scheme buys, that a blown rough cut only ruins the part it is on. I offered to cost it; he had not replied when the session ended. **Do not implement it unprompted — but it is the first thing to raise if he objects to the $793.**

**Delivery note:** the first two times I reported this change he could not see it. Both causes were on my side, not his. See [[check-it-reached-him-not-just-computed]].
