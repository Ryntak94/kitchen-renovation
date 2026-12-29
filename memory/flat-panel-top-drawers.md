---
name: flat-panel-top-drawers
description: Top drawer of every stack is a flat panel in solid hard maple, deeper drawers stay shaker; decided 2026-12-28 by Ryan's wife
metadata:
  type: project
---

Decided 2026-12-28, originating with Ryan's wife: **flat panel fronts on the
top drawers, five-piece shaker on the larger deeper ones.** Implemented as a
POSITION rule (`flatPanelTopDrawer`), the top row of any stack including a
lone drawer over doors — which splits this kitchen 5 flat / 8 shaker, and on
every one of the thirteen position and height agree.

**Material is solid hard maple, not ply** (`flatPanelStock: 'hardwood'`), and
Ryan raised that himself. The deciding facts: these fronts are only 6"–6 9/16"
tall, so each is a SINGLE BOARD — no glue-up, no flattening, no planer (the
tool list still has none). Ply would have put iron-on banding on four show
edges of a front you pull daily, which he already rejected once on the shelf
nosing. Cost: $12,041.78 against $11,979.46 in ply — and only $8.25 above the
all-shaker plan the slabs replaced, one hour less work, 26 lf less banding.

Two knock-ons to keep straight:
- The rail-band fixing from [[drawer-front-fixing]] now scopes to the **eight
  shaker fronts only**. A slab is solid 3/4" everywhere; screws land anywhere.
- The prototype's loose second drawer front is **gone** — it compared 2 1/4"
  vs 1 3/4" rails and a slab has no rails. Ryan chose this knowing the piece
  then rehearses none of the eight shaker drawer fronts. Written into the
  tab's "what it does not prove".

Watch out: 6 9/16" + the 1" cut allowance is 7 9/16" of board, past a 1x8's
7 1/4". Irrelevant for the kitchen's rough random-width stock, decisive for
any S4S order.

**Boards on hand, declared 2026-12-28** (`PROTOTYPE.boardsOnHand`): Ryan owns
a 9-ft 1x8 and a 4-ft 1x4 and had to tell me twice, because the planner kept
printing "buy 2 x 8-ft 1x8". `planFromStock()` now answers what the rack
covers before anything is priced, and it models the cut the purchase planner
cannot: a part wider than half the board is CROSSCUT off one end as a block,
and the remainder of that same board still rips narrow. Those two boards
cover the whole prototype — lumber line $0, first trip $645 -> $526 — with
1 spare door stile and NO spare flat front.

Related: [[drawer-box-corner-joint]], [[ryan-reaches-for-existing-shop-idioms]].
