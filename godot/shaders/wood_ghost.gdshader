// A part you are seeing through: ghosted by hand, or scenery the camera has
// got behind. Same board as wood.gdshader, same grain, 15% of the opacity.
//
// depth_draw_never, not depth_draw_opaque: a ghost that writes depth keeps
// hiding whatever is behind it, which is the one thing ghosting exists to
// show. (depth_draw_opaque would amount to the same thing here -- a blended
// material is never opaque, so it would never write depth -- but saying it
// outright means the next person does not have to work that out, and it was
// exactly that confusion that left the solid shader silently depthless.)
//
// Ghosts therefore sort among themselves rather than depth-test, which is the
// ordinary price of transparency and costs nothing here: they are faint, and
// you are looking at what lies beyond them, not at them.

shader_type spatial;
render_mode blend_mix, cull_back, diffuse_lambert, specular_disabled, depth_draw_never;

#include "res://shaders/wood_grain.gdshaderinc"

void fragment() {
	ALBEDO = wood_albedo(UV);
	ALPHA = base_color.a * alpha;
	ROUGHNESS = 0.7;
	METALLIC = 0.0;
}
