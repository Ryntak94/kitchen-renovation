// A part at full strength. OPAQUE, and that word is doing real work.
//
// This shader used to declare `blend_mix` and carry an `ALPHA` write so that
// one material could serve both a solid part and a ghosted one. In Godot a
// material is transparent if its render_mode says blend, or if the shader
// writes ALPHA at all -- the alpha VALUE never enters into it. And a
// transparent material with `depth_draw_opaque` writes no depth, because it is
// not opaque. So every part in the drawing was transparent, nothing wrote
// depth, and the entire scene was resolved by sorting whole objects back to
// front: a painter's algorithm over a cabinet.
//
// What that cost: on the prototype piece, the 4-foot sheet of drywall is
// centred on the wall and the cabinet's 2-foot back is offset to the left of
// it, so their centroids swap order about eight degrees off straight-on. Past
// that point the wall painted straight over the back of the box and the
// carcass came out hollow -- no error, no warning, just a missing part that
// came back if you turned another few degrees. Any two parts can do this; the
// wall and the back were merely the biggest and the most obvious.
//
// So opacity is now a property of the shader, not of a uniform: this one is
// opaque and writes depth, wood_ghost.gdshader blends and does not, and
// app.gd swaps a material between them when a part is ghosted. The colour
// itself lives in wood_grain.gdshaderinc so the two cannot drift apart.

shader_type spatial;
// No blend mode and no ALPHA write below, which is what keeps this in the
// opaque pass and writing depth. Adding either one back reopens everything
// in the header above.
render_mode cull_back, diffuse_lambert, specular_disabled;

#include "res://shaders/wood_grain.gdshaderinc"

void fragment() {
	ALBEDO = wood_albedo(UV);
	ROUGHNESS = 0.7;
	METALLIC = 0.0;
}
