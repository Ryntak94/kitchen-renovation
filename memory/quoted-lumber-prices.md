---
name: quoted-lumber-prices
description: Real supplier quotes Ryan has gathered, and the board sizes they imply — replaces invented placeholder prices.
metadata:
  type: reference
---

Prices Ryan has actually been quoted, as opposed to the invented placeholders in `scripts/lib/defaults.mjs`:

- **2026-12-14 — hard maple 1x4 S4S, $3.40/lf** = $0.85 per nominal inch = **$10.20/bf** at the nominal 4/4 thickness, about 36% over the plan's $7.50/bf rough figure.
- **2026-12-14 — hard maple 1x10 S4S, $12.25/lf** = $1.225 per nominal inch. **Price per linear foot does not scale with width** — the 1x10 came in 44% over the straight-line extrapolation from the 1x4, because wide clear stock is scarcer. Do not extrapolate narrow-board prices onto wide boards.

**2026-12-23 — all three plywood sheets quoted, per sheet.** 3/4" maple **$113.95** (was $95), 1/2" maple **$119.95** (was $72), 1/4" maple **$48.95** (was an invented $32). Kitchen estimate $10,367.08 → **$11,206.71**. `placeholder: true` is now gone from every sheet price in the plan — the 1/4" was the last invented number in the catalog.

- **The 1/2" costs MORE per sheet than the 3/4", and the reason is GRADE, not a mis-quote.** He explained it the same turn: this supplier stocks 1/2" only in **A-1**, while the 3/4" can be had in **B-2**. Both grades are now on the catalog entries. I was right to flag the inversion and wrong to guess the cause (I reached for baltic birch / marine); **ask what differs rather than listing what might.**
- Consequence of the grades, both now in the plan: he is paying a premium A-1 face for **backs**, which face a wall and which nobody will ever see — the bulk of the 1/2". If another supplier sells 1/2" in B-2, the backs alone are worth a second call. The drawer box sides and flat-back door panels do earn the A-1.
- Pattern repeat of the 1x4/1x10 lesson below: **sheet price does not scale with thickness either.** Do not interpolate or extrapolate a sheet price from another thickness.

**Still unquoted and load-bearing: the 1x8.** The prototype plan buys one 10-ft 1x8 (8-ft until the second drawer front went on 2026-12-17) and costs it at an interpolated $6.80/lf; given the 1x10 surprise the real number is probably higher. It would have to reach $10.20/lf before three 1x4s became the better buy, so the plan survives a fair-sized miss — but get the number.

Also unquoted, flagged `placeholder: true`: 1/4" maple plywood at $32/sheet.

**Why:** a quote turns a guess into a number the plan can be trusted on, and the per-lf-to-per-bf conversion is the step that makes a yard's price comparable to the catalog's.

**How to apply:** when a new quote arrives, convert to $/bf at the *nominal* thickness, set it in `defaults.mjs`, drop any `placeholder` flag, and add a `quoted` date. Ask what unit the price is in — $/lf and $/bf differ by 3x on 1x4 and the mistake is invisible. See [[kitchen-plan-external-blockers]].
