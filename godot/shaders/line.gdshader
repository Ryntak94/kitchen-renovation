// The line work: every silhouette and every crease, depth-tested.
//
// Without this a shelf inside a cabinet is invisible. It is the same material
// and the same colour as the sides around it, flat-shaded and unshadowed, so
// the shelf's top face and the box interior come out the same tone and there
// is nothing to say where one stops. The software renderer this replaces drew
// these lines with hidden-line removal, and that is most of what made a
// housing readable. The solid on its own is not a drawing.
//
// The nudge is the whole trick. These segments lie exactly ON the faces they
// bound, so without it they z-fight with the surface and break up as you spin.
// Pulling the vertex a hair toward the camera IN VIEW SPACE fixes it and works
// under both depth conventions, which a clip-space depth offset does not --
// Godot's Vulkan renderers are reverse-Z and GL Compatibility is not.
//
// If lines shimmer or dash, raise `nudge`. If they start showing through parts
// that are genuinely in front of them, lower it. 1.5 mm against parts 1/2" to
// 8 feet long is a wide margin, but it is one number.

shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_opaque, shadows_disabled;

uniform vec4 line_color : source_color = vec4(0.09, 0.075, 0.06, 1.0);
uniform float nudge = 0.0015;   // metres toward the camera

void vertex() {
	vec4 view = MODELVIEW_MATRIX * vec4(VERTEX, 1.0);
	view.xyz += normalize(-view.xyz) * nudge;
	POSITION = PROJECTION_MATRIX * view;
}

void fragment() {
	ALBEDO = line_color.rgb;
	ALPHA = line_color.a;
}
