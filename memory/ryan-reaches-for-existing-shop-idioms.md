---
name: ryan-reaches-for-existing-shop-idioms
description: Ryan proposes solutions that reuse a technique already in the plan; check for one before inventing new joinery.
metadata:
  type: user
---

Ryan solves construction problems by reusing a technique already established elsewhere in the build rather than adopting a new one. On 2026-12-14 I specced a flat-back shaker door as a stub-tenoned frame with a rabbet routed round the back of the assembled opening — new joinery, new tooling, chiselled corners. He came back with: keep cope-and-stick, rabbet the *panel* instead, thick side to the back. That is exactly the trick the plan already uses on the drawer bottoms (`drawerBottomThickness` 1/2" rabbeted to a 1/4" tongue), and it was strictly better — no new setup, no new tooling, and it turned out 1/2" is the *only* panel thickness that finishes flush in a centred 1/4" groove in 3/4" stock.

**Why:** he is building this himself and counts setups and tooling, not just parts. A solution that adds an operation to an existing setup beats one that adds a setup.

**How to apply:** before proposing new joinery, grep the standards in `scripts/lib/defaults.mjs` for a technique that already solves the same shape, and lead with that. If a new method really is needed, say what existing setup it replaces and what it costs in hours. See [[ryan-diy-kitchen-builder]] and [[explain-the-shape-before-the-numbers]].
