---
name: verify-measurement-arithmetic
description: Sum supplied dimensions against the stated total and surface contradictions before building anything on them.
metadata:
  type: feedback
---

When Ryan supplies room or cabinet dimensions, check that the segments add up to the stated total, and check them against everything already recorded, before acting on them.

**Why:** this repeatedly caught real errors that would have produced an unbuildable plan. A window position taken literally put the sink centreline inside the dishwasher bay. A "6 inch gap" turned out to be two 3" fillers flanking a cabinet, which only became clear because 24 + 3 + 30 + 3 came to exactly 60. A 15" cabinet could not physically be the corner cabinet he described, because at a 24"-deep corner it would have been entirely blind with no opening. Each was found by arithmetic, not intuition, and each time he corrected the input rather than the plan.

**How to apply:** state the check explicitly ("60 + 30 + 60 = 150 ✓"). When a number admits two readings, compute both, show which one closes and which one contradicts something already known, build the one that works, and ask. Never silently pick an interpretation. The same habit applies to my own output — validation caught a 30" sink in a 30" cabinet in demo data I had written myself.

See [[ryan-diy-kitchen-builder]], [[kitchen-plan-external-blockers]].
