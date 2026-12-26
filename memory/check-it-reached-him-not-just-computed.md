---
name: check-it-reached-him-not-just-computed
description: "When Ryan says he cannot see a change, assume the rendering or the delivery path is at fault before assuming he looked in the wrong place — twice in one session the data was correct and the presentation was not."
metadata: 
  node_type: memory
  type: feedback
  originSessionId: 3512dc3b-7d87-4597-ba8a-c4fc9207520d
  modified: 2026-12-24T15:57:47.014Z
---

"I don't see it really reflected" is a bug report about my output, not about his looking.

**Why:** on 2026-12-24 he said this twice about the same change, and both times the computed data was already correct and verifiable — and both times something between the data and his eyes was broken.

1. I had rendered the new rough-size columns with `class="faint"`, as two extra numeric columns in an eleven-column table that scrolls horizontally behind a long Note column. Technically present, visually absent. Fixed by collapsing them into one bold `① Cut this (rough)` / `② Trim to this (finished)` pair.
2. `site/index.html` loaded `data.js` and `app.js` with no cache-buster, and over `file://` there are no cache headers at all — so every rebuild I announced was being served to him as the old `app.js`. `scripts/build.mjs` now stamps both tags with `?v=<builtAt base36>`, and the footer shows build *time*, not just date, so the build he is reading is identifiable at a glance. **Assume this class of problem is fixed now, but check the footer stamp first if it recurs.**

**How to apply:** before explaining where to look, render the tab and read the actual HTML or SVG text nodes — `scripts/test-render.mjs`'s DOM shim will do it headlessly in a few lines. Then say what the file contains, with the real numbers, so he can verify rather than take my word. And when the data turns out to be right, say plainly that the presentation was my mistake instead of narrating that it was there all along.

Related: the same instinct as [[verify-measurement-arithmetic]] — check, do not assert. See [[ryan-diy-kitchen-builder]], [[cut-allowance-and-factory-edges]].
