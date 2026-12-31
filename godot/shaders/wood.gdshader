// Unfinished maple, read as shop information rather than as a photograph.
//
// Two things this has to say that a flat colour cannot:
//
//   SHEET FACE vs SAWN EDGE. Every part is told apart by which of its faces
//   are the sheet's own and which were cut, because that is what you look at
//   when you are deciding which way a part goes into a box. The darker tone
//   comes in from the exporter as a separate material per primitive.
//
//   GRAIN DIRECTION. The cut list pins grain on every part the eye lands on,
//   and until now nothing in this project drew it. UVs arrive in INCHES with
//   u ALONG the part's grain axis and v ACROSS it, so the lines below are a
//   real spacing on a real board, and a part rotated 90 degrees in the nest
//   looks wrong here the same way it would look wrong in the room.
//
//   Figure runs PARALLEL to the grain, so the bands repeat across v and run
//   along u. Keying them to u instead draws every board quartersawn the wrong
//   way round -- a back pinned across its width comes out with the lines
//   standing up, which is the one thing the pinning exists to prevent.

shader_type spatial;
// depth_draw_opaque, not depth_prepass_alpha: a prepass is for cutouts, and it
// would let a ghosted part keep writing depth and so keep hiding the housing
// behind it -- which is the one thing ghosting exists to show.
render_mode blend_mix, cull_back, diffuse_lambert, specular_disabled, depth_draw_opaque;

uniform vec4 base_color : source_color = vec4(0.92, 0.82, 0.68, 1.0);
uniform float alpha : hint_range(0.0, 1.0) = 1.0;
uniform float grain_strength : hint_range(0.0, 1.0) = 0.18;
uniform float grain_period = 0.55;   // inches between lines, measured ACROSS the grain
uniform bool show_grain = true;

// Cheap 1D value noise: enough to keep the lines from reading as a ruler.
float hash(float n) { return fract(sin(n) * 43758.5453123); }
float noise(float x) {
	float i = floor(x), f = fract(x);
	return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f));
}

void fragment() {
	vec3 col = base_color.rgb;
	if (show_grain) {
		// Bands repeat ACROSS the grain (v) and run ALONG it (u). The wander is
		// a function of u, so a line wavers as it travels the length of the
		// board rather than the spacing changing across its width.
		float across = UV.y / max(grain_period, 0.01);
		float wander = noise(UV.x * 0.7) * 0.6 + noise(UV.x * 2.3) * 0.25;
		float band = abs(fract(across + wander) - 0.5) * 2.0;
		float line = smoothstep(0.45, 1.0, band);
		col *= 1.0 - grain_strength * line;
	}
	ALBEDO = col;
	ALPHA = base_color.a * alpha;
	ROUGHNESS = 0.7;
	METALLIC = 0.0;
}
