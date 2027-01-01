// Unfinished maple, read as shop information rather than as a photograph.
//
// The colour is shared by both wood shaders -- wood.gdshader for a part at
// full strength and wood_ghost.gdshader for one you are seeing through -- so
// that a ghost is the same board, just fainter. The two exist ONLY because a
// material's opacity is fixed at compile time in its render_mode and the
// difference matters enormously; see the header of each.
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
//
//   BAND SPACING IS SMALLER THAN A PIXEL, OFTEN. The figure is procedural, so
//   there is no mipmap to fall back on, and a face turned away from the camera
//   foreshortens until its bands land closer together than the pixels drawing
//   them. A 30" x 23.25" side seen near edge-on puts 42 bands into about a
//   hundred pixels, and what you get is not fine grain but interference --
//   chevrons crawling across the panel, hiding the very housings the drawing
//   exists to show. So the lines are measured in SCREEN space as well as in
//   inches: the soft edge never shrinks below a pixel, and past Nyquist the
//   figure dissolves into its own average tone. Average, not nothing -- fading
//   to nothing would make a panel visibly lighten as it turned away.

uniform vec4 base_color : source_color = vec4(0.92, 0.82, 0.68, 1.0);
uniform float alpha : hint_range(0.0, 1.0) = 1.0;
uniform float grain_strength : hint_range(0.0, 1.0) = 0.18;
uniform float grain_period = 0.55;   // inches between lines, measured ACROSS the grain
uniform bool show_grain = true;

// The average of smoothstep(0.45, 1.0, band) over a band, which is uniform on
// [0, 1]: 0.55 wide, and a smoothstep averages half over its own span.
const float LINE_MEAN = 0.275;

// Cheap 1D value noise: enough to keep the lines from reading as a ruler.
float hash(float n) { return fract(sin(n) * 43758.5453123); }
float noise(float x) {
	float i = floor(x), f = fract(x);
	return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f));
}

vec3 wood_albedo(vec2 uv) {
	vec3 col = base_color.rgb;
	if (show_grain) {
		// Bands repeat ACROSS the grain (v) and run ALONG it (u). The wander is
		// a function of u, so a line wavers as it travels the length of the
		// board rather than the spacing changing across its width.
		float across = uv.y / max(grain_period, 0.01);
		float wander = noise(uv.x * 0.7) * 0.6 + noise(uv.x * 2.3) * 0.25;
		float phase = across + wander;
		float band = abs(fract(phase) - 0.5) * 2.0;

		// Bands per pixel, wander included: the wander tilts the lines, and a
		// tilted line crosses more bands per pixel than a level one does.
		float w = fwidth(phase);

		// Widen the line's soft edge by a pixel's worth of band, so an edge-on
		// face blurs its figure instead of strobing it.
		float line = smoothstep(0.45 - w * 1.5, 1.0 + w * 1.5, band);
		// Then let go entirely between four pixels a band and two. LINE_MEAN is
		// the average of the unfaded line over a whole band, so the panel holds
		// the tone it had rather than brightening as the figure leaves.
		line = mix(line, LINE_MEAN, smoothstep(0.25, 0.5, w));
		col *= 1.0 - grain_strength * line;
	}
	return col;
}
