---
name: seeing-the-godot-viewer-without-a-browser
description: No browser automation in this session — render the Godot viewer to PNGs on the desktop instead of guessing at what Ryan sees
metadata: 
  node_type: memory
  type: project
  originSessionId: 7f0ac71b-963b-43cd-8a88-0029682a6d9d
  modified: 2027-01-01T15:43:59.352Z
---

There is no Playwright, no Puppeteer and no Godot MCP server on this machine, and the
Claude-in-Chrome extension is not connected. To actually see what the viewer draws:

```
KITCHEN_MODEL=proto-carcass godot --path godot --rendering-driver opengl3 \
  --audio-driver Dummy --quit-after 40 --write-movie <dir>/f.png
```

`--write-movie` with a `.png` path makes Godot write a frame sequence; `DISPLAY=:0` exists so
the GL context is real. `--rendering-driver opengl3` is the same GL Compatibility renderer the
web export uses, so desktop output is representative of everything except WebGL-specific faults.
`KITCHEN_MODEL` is three lines added to `_wanted_id()` in `godot/scripts/app.gd` — on the web the
model comes from `?model=`, which desktop has no equivalent for. ImageMagick is available for
cropping and pixel-doubling the result.

**Why:** Ryan reports viewer problems in his own words ("texture errors", "I can't see things").
Two turns went into asking him what he meant when one render would have shown it.

**How to apply:** When he reports something visual in the viewer, render it and look before
asking him anything. Then deliver the before/after as images he can open — see
[[check-it-reached-him-not-just-computed]].
