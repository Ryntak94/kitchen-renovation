extends Node3D

## The 3D viewer.
##
## Replaces site/viewer.html. Godot renders; Node still owns the geometry --
## every triangle here came out of scripts/lib/parts3d.mjs by way of
## scripts/lib/gltf.mjs, so a change to a housing in STANDARDS moves this
## drawing the same build it moves the cut list.
##
## Keys: 1-8 corner views · F K L R T U faces · G ghost · H hide · I isolate
##       E explode · V walk / orbit · WASD to walk
##
## The part list is multi-select, the way a file manager is: click one,
## ctrl-click to add or drop one, shift-click for a range. Isolate and Ghost
## rest then act on the whole selection, because the question at the bench is
## usually about two or three parts meeting, not one part alone.

const WOOD := preload("res://shaders/wood.gdshader")
const WOOD_GHOST := preload("res://shaders/wood_ghost.gdshader")
const LINE := preload("res://shaders/line.gdshader")

# The same preset viewpoints as scripts/lib/views3d.mjs, so a view named here
# and a view named there are the same view.
const CORNERS := [
	{ "label": "Front left, above", "az": -35.0, "el": 25.0 },
	{ "label": "Front right, above", "az": 35.0, "el": 25.0 },
	{ "label": "Rear right, above", "az": 145.0, "el": 25.0 },
	{ "label": "Rear left, above", "az": -145.0, "el": 25.0 },
	{ "label": "Front left, below", "az": -35.0, "el": -25.0 },
	{ "label": "Front right, below", "az": 35.0, "el": -25.0 },
	{ "label": "Rear right, below", "az": 145.0, "el": -25.0 },
	{ "label": "Rear left, below", "az": -145.0, "el": -25.0 },
]
const FACES := [
	{ "label": "Front", "az": 0.0, "el": 0.0, "key": KEY_F },
	{ "label": "Rear", "az": 180.0, "el": 0.0, "key": KEY_K },
	{ "label": "Left", "az": -90.0, "el": 0.0, "key": KEY_L },
	{ "label": "Right", "az": 90.0, "el": 0.0, "key": KEY_R },
	{ "label": "Top", "az": 0.0, "el": 89.9, "key": KEY_T },
	{ "label": "Bottom", "az": 0.0, "el": -89.9, "key": KEY_U },
]

const LINE_COLOUR := Color(0.09, 0.075, 0.06)

# The site's own palette, so the viewer and the plan look like one thing.
const C_PANEL := Color("#f3eee6")
const C_BORDER := Color("#e3dbd0")
const C_TEXT := Color("#282220")
const C_DIM := Color("#6b6058")
const C_ACCENT := Color("#8a5a2b")

var loader: ModelLoader
var orbit: OrbitCamera
var walk: WalkCamera

var index := {}
var flat: Array = []              # every item, in picker order
var current := {}                 # the loaded model's sidecar
var part_nodes: Array = []        # MeshInstance3D per sidecar part, same order
var rest: Array = []              # each part's un-exploded position
var shaders: Array = []           # ShaderMaterials per part, for ghosting
var hidden := {}
var ghosted := {}

# Scenery, and whether it is currently standing in your way. The wall the
# prototype hangs on is part of the drawing from the front and an obstruction
# from the back, and which one it is changes as you orbit -- so it is decided
# every frame rather than once, and decided here rather than by you.
var context_parts: Array[int] = []
var context_origin := Vector3.ZERO
var room_dir := Vector3.ZERO      # from the scenery toward the subject; ZERO disables
var see_through := false
var selection: Array[int] = []
var base_colors: Array = []        # the unselected colour of every surface
var exploding := 0.0

# UI
var picker: OptionButton
var part_list: ItemList
var hud: Label
var note_label: RichTextLabel
var explode_slider: HSlider
var mode_button: Button
var subtitle: Label

func _ready() -> void:
	loader = ModelLoader.new()
	add_child(loader)
	_build_world()
	_build_ui()
	await _load_index()

## Put a failure on the SCREEN. On the web every error in the loader went to
## push_error, which is the browser console -- so a build that could not reach
## its models looked identical to one with nothing to show, and the page just
## sat there empty. The URL it tried is the first thing anyone needs.
func _report(what: String) -> void:
	subtitle.text = what
	var where: String = loader.base_url()
	note_label.text = "[b]%s[/b]\n\n%s\n\nLooking in:\n%s\n\nThe models are written by [code]npm run build[/code] into [code]site/models/[/code], and are served next to this page, not inside it." % [
		what,
		loader.last_error if loader.last_error != "" else "No error was reported, which usually means the index parsed but was empty.",
		where if where != "" else "(could not be determined)",
	]

# ---- world ---------------------------------------------------------------

func _build_world() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.98, 0.972, 0.961)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(1, 1, 1)
	env.ambient_light_energy = 0.55
	var world := WorldEnvironment.new()
	world.environment = env
	add_child(world)

	# Two lights, no shadows: the job of the shading here is to tell one face
	# of a part from another, and a shadow across a dado only hides it.
	#
	# The energies are a BUDGET, not a look. Godot's default tonemap is LINEAR
	# with white at 1.0 -- a hard clip -- so a face lit past 1.0 rails, and two
	# faces at different angles come out the same 255. That is the shading's one
	# job, lost. The brightest material here is drywall at sRGB 236 (linear
	# 0.853), and a face square to the key sees ambient + key, so that sum has to
	# stay under about 1.07 for the brightest face to land near 245 rather than
	# on the ceiling. 0.55 + 0.52 = 1.07. The fill is scaled to match.
	#
	# Ambient is deliberately the largest term. It sets the darkest tone any face
	# can have, and a shop drawing wants a tight legible range -- drywall runs
	# 182 to 245 across every orientation -- not photographic contrast.
	for spec in [{ "rot": Vector3(-35.0, -40.0, 0.0), "e": 0.52 }, { "rot": Vector3(-20.0, 140.0, 0.0), "e": 0.22 }]:
		var light := DirectionalLight3D.new()
		light.rotation_degrees = spec["rot"]
		light.light_energy = spec["e"]
		light.shadow_enabled = false
		add_child(light)

	orbit = OrbitCamera.new()
	orbit.projection = Camera3D.PROJECTION_ORTHOGONAL
	add_child(orbit)
	walk = WalkCamera.new()
	add_child(walk)
	orbit.current = true

# ---- ui ------------------------------------------------------------------

func _build_ui() -> void:
	var ui := CanvasLayer.new()
	add_child(ui)

	var row := HBoxContainer.new()
	row.set_anchors_preset(Control.PRESET_FULL_RECT)
	row.add_theme_constant_override("separation", 0)
	ui.add_child(row)

	# left: the picker and the parts
	var left := _panel(276)
	row.add_child(left.get_parent().get_parent())

	subtitle = Label.new()
	subtitle.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	subtitle.add_theme_color_override("font_color", C_TEXT)
	left.add_child(subtitle)

	picker = OptionButton.new()
	picker.item_selected.connect(_on_pick)
	left.add_child(picker)

	var nav := HBoxContainer.new()
	left.add_child(nav)
	for spec in [{ "t": "‹ Prev", "d": -1 }, { "t": "Next ›", "d": 1 }]:
		var b := Button.new()
		b.text = spec["t"]
		b.pressed.connect(_step.bind(spec["d"]))
		nav.add_child(b)

	left.add_child(_heading("Parts"))
	var acts := HBoxContainer.new()
	left.add_child(acts)
	for spec in [{ "t": "Show all", "f": _show_all }, { "t": "Isolate", "f": _isolate }, { "t": "Ghost rest", "f": _ghost_rest }]:
		var b := Button.new()
		b.text = spec["t"]
		b.pressed.connect(spec["f"])
		acts.add_child(b)

	part_list = ItemList.new()
	part_list.size_flags_vertical = Control.SIZE_EXPAND_FILL
	# SELECT_MULTI is what gives ctrl-click and shift-click their usual
	# meanings; Godot handles both modifiers itself, so there is no key
	# handling here to get subtly wrong.
	part_list.select_mode = ItemList.SELECT_MULTI
	part_list.allow_reselect = true
	part_list.multi_selected.connect(_on_multi)
	# Default ItemList is light text on a dark panel, which on this background
	# came out grey on grey and could not be read at all.
	var list_bg := StyleBoxFlat.new()
	list_bg.bg_color = Color("#fbf8f3")
	list_bg.border_color = C_BORDER
	list_bg.set_border_width_all(1)
	part_list.add_theme_stylebox_override("panel", list_bg)
	part_list.add_theme_color_override("font_color", C_TEXT)
	part_list.add_theme_color_override("font_selected_color", Color("#fbf8f3"))
	var sel_bg := StyleBoxFlat.new()
	sel_bg.bg_color = C_ACCENT
	part_list.add_theme_stylebox_override("selected", sel_bg)
	part_list.add_theme_stylebox_override("selected_focus", sel_bg)
	left.add_child(part_list)

	# middle: the stage. Nothing in it -- the 3D world shows through.
	var stage := Control.new()
	stage.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	stage.mouse_filter = Control.MOUSE_FILTER_IGNORE
	row.add_child(stage)

	var hud_style := StyleBoxFlat.new()
	hud_style.bg_color = Color(C_PANEL.r, C_PANEL.g, C_PANEL.b, 0.92)
	hud_style.set_corner_radius_all(4)
	for side in ["left", "right", "top", "bottom"]:
		hud_style.set("content_margin_" + side, 6)
	var hud_box := PanelContainer.new()
	hud_box.add_theme_stylebox_override("panel", hud_style)
	hud_box.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE, Control.PRESET_MODE_MINSIZE)
	hud_box.offset_left = 10
	hud_box.offset_right = -10
	hud_box.offset_top = -40
	hud_box.offset_bottom = -10
	hud_box.grow_vertical = Control.GROW_DIRECTION_BEGIN
	stage.add_child(hud_box)
	hud = Label.new()
	hud.add_theme_color_override("font_color", C_DIM)
	hud.clip_text = true
	hud_box.add_child(hud)

	# right: views and controls
	var right := _panel(252)
	row.add_child(right.get_parent().get_parent())

	right.add_child(_heading("Eight corners"))
	var corners := GridContainer.new()
	corners.columns = 2
	right.add_child(corners)
	for i in CORNERS.size():
		var b := Button.new()
		b.text = "%d  %s" % [i + 1, CORNERS[i]["label"]]
		b.pressed.connect(_view.bind(CORNERS[i]["az"], CORNERS[i]["el"]))
		corners.add_child(b)

	right.add_child(_heading("Six faces"))
	var faces := GridContainer.new()
	faces.columns = 3
	right.add_child(faces)
	for f in FACES:
		var b := Button.new()
		b.text = f["label"]
		b.pressed.connect(_view.bind(f["az"], f["el"]))
		faces.add_child(b)

	right.add_child(_heading("Controls"))
	explode_slider = HSlider.new()
	explode_slider.min_value = 0.0
	explode_slider.max_value = 1.0
	explode_slider.step = 0.01
	explode_slider.value_changed.connect(_on_explode)
	right.add_child(_labelled("Exploded", explode_slider))

	var toggles := HBoxContainer.new()
	right.add_child(toggles)
	var fit := Button.new()
	fit.text = "Fit"
	fit.pressed.connect(_fit)
	toggles.add_child(fit)
	var persp := Button.new()
	persp.text = "Perspective"
	persp.toggle_mode = true
	persp.toggled.connect(func(on: bool) -> void:
		orbit.projection = Camera3D.PROJECTION_PERSPECTIVE if on else Camera3D.PROJECTION_ORTHOGONAL
		orbit.apply())
	toggles.add_child(persp)

	mode_button = Button.new()
	mode_button.text = "Walk the room"
	mode_button.toggle_mode = true
	mode_button.toggled.connect(_set_walking)
	right.add_child(mode_button)

	right.add_child(_heading("Selected part"))
	note_label = RichTextLabel.new()
	note_label.size_flags_vertical = Control.SIZE_EXPAND_FILL
	note_label.fit_content = true
	note_label.bbcode_enabled = true
	note_label.add_theme_color_override("default_color", C_TEXT)
	note_label.text = "Click a part. Ctrl-click to add one, shift-click for a range."
	right.add_child(note_label)

## An opaque side panel. Without the background these controls sat directly on
## the 3D view: the labels were unreadable against the model and the part list
## read as grey striping across whatever was behind it.
func _panel(width: float) -> VBoxContainer:
	var style := StyleBoxFlat.new()
	style.bg_color = C_PANEL
	style.border_color = C_BORDER
	style.border_width_left = 1
	style.border_width_right = 1
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", style)
	panel.custom_minimum_size = Vector2(width, 0)
	var margin := MarginContainer.new()
	for side in ["left", "right", "top", "bottom"]:
		margin.add_theme_constant_override("margin_" + side, 10)
	panel.add_child(margin)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 6)
	margin.add_child(box)
	return box

func _heading(text: String) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_color_override("font_color", C_ACCENT)
	return l

func _labelled(text: String, control: Control) -> VBoxContainer:
	var box := VBoxContainer.new()
	box.add_child(_heading(text))
	box.add_child(control)
	return box

# ---- loading -------------------------------------------------------------

func _load_index() -> void:
	index = await loader.load_index()
	if index.is_empty():
		_report("No models loaded")
		return
	flat.clear()
	picker.clear()
	for group in index.get("groups", []):
		picker.add_separator(String(group.get("group", "")))
		for item in group.get("items", []):
			picker.add_item(String(item.get("label", item.get("id", "?"))))
			picker.set_item_metadata(picker.item_count - 1, item)
			flat.append(item)
	await _open(_wanted_id())

## ?model=B1-carcass in the URL opens that model directly, so the plan site can
## link at a cabinet or a joint rather than at a dropdown.
func _wanted_id() -> String:
	if OS.has_feature("web"):
		var q: Variant = JavaScriptBridge.eval("new URLSearchParams(window.location.search).get('model') || ''", true)
		if q != null and String(q) != "":
			return String(q)
	var envid := OS.get_environment("KITCHEN_MODEL")
	if envid != "":
		return envid
	return String(flat[0].get("id", "")) if not flat.is_empty() else ""

func _item_for(id: String) -> Dictionary:
	for item in flat:
		if String(item.get("id", "")) == id:
			return item
	return flat[0] if not flat.is_empty() else {}

func _open(id: String) -> void:
	var item := _item_for(id)
	if item.is_empty():
		return
	var got := await loader.load_model(item)
	if got.is_empty():
		_report("Could not load %s" % id)
		return

	for child in get_children():
		if child.has_meta("model_root"):
			child.queue_free()
	var root: Node3D = got["root"]
	root.set_meta("model_root", true)
	add_child(root)

	current = got["meta"]
	part_nodes = []
	rest = []
	shaders = []
	hidden.clear()
	ghosted.clear()
	selection.clear()
	base_colors.clear()
	context_parts.clear()
	room_dir = Vector3.ZERO
	see_through = false
	_collect(root)
	_find_context()
	_apply_materials()
	_fill_part_list()
	_describe_selection()

	subtitle.text = String(current.get("label", id))
	for i in picker.item_count:
		var meta: Variant = picker.get_item_metadata(i)
		if meta is Dictionary and String(meta.get("id", "")) == String(item.get("id", "")):
			picker.select(i)

	var view: Dictionary = current.get("view", {})
	orbit.azimuth = float(view.get("azimuth", 35.0))
	orbit.elevation = float(view.get("elevation", 25.0))
	explode_slider.set_value_no_signal(float(current.get("explodeDefault", 0.0)))
	exploding = float(current.get("explodeDefault", 0.0))
	_apply_explode()
	_fit()
	_update_hud()

func _collect(node: Node) -> void:
	if node is MeshInstance3D:
		part_nodes.append(node)
		rest.append((node as MeshInstance3D).position)
	for child in node.get_children():
		_collect(child)

## Which parts are scenery, and which way the subject lies from them.
##
## Both centroids are taken at REST, before any explode, so sliding the parts
## apart cannot swing the test. Nothing happens unless the model has both a
## scenery part and a subject part: proto-facade is all wall, and there you are
## looking AT it, not past it.
func _find_context() -> void:
	var parts: Array = current.get("parts", [])
	var scenery := Vector3.ZERO
	var subject := Vector3.ZERO
	var n_scenery := 0
	var n_subject := 0
	for i in part_nodes.size():
		var mi: MeshInstance3D = part_nodes[i]
		var centre: Vector3 = mi.global_transform * mi.get_aabb().get_center()
		if i < parts.size() and bool(parts[i].get("context", false)):
			context_parts.append(i)
			scenery += centre
			n_scenery += 1
		else:
			subject += centre
			n_subject += 1
	if n_scenery == 0 or n_subject == 0:
		return
	context_origin = scenery / float(n_scenery)
	var toward: Vector3 = (subject / float(n_subject)) - context_origin
	if toward.length() > 0.001:
		room_dir = toward.normalized()

## The camera's own direction, not its position: the orbit camera is
## ORTHOGONAL, and an orthogonal camera can sit anywhere along its axis without
## that meaning anything. Where it LOOKS is the whole question.
##
## The 0.05 is a deadband. Edge-on to the wall the dot product sits on zero and
## noise alone would flip it, and scenery blinking between solid and ghosted as
## you drag is worse than either state.
func _process(_delta: float) -> void:
	if room_dir == Vector3.ZERO:
		return
	var cam := get_viewport().get_camera_3d()
	if cam == null:
		return
	var looking: Vector3 = -cam.global_transform.basis.z
	var blocked := looking.dot(room_dir) > 0.05
	if blocked == see_through:
		return
	see_through = blocked
	_refresh_visibility()

# ---- look ----------------------------------------------------------------

func _apply_materials() -> void:
	shaders.resize(part_nodes.size())
	base_colors.resize(part_nodes.size())
	var parts: Array = current.get("parts", [])
	for i in part_nodes.size():
		var mi: MeshInstance3D = part_nodes[i]
		# Grain is only drawn where the cut list PINS it. On a part the nest may
		# rotate, the exporter claims no direction and neither does this.
		var pinned := i < parts.size() and parts[i].get("grainAxis", null) != null
		var mats: Array = []
		var colours: Array = []
		for s in mi.mesh.get_surface_count():
			# The crease lines are their own PRIMITIVE_LINES surface. They get an
			# unshaded material and are deliberately NOT collected into `mats`,
			# so ghosting never fades them: a ghost is a part at 15% with its
			# edges still at full strength, which is the only way you can see
			# what is behind it AND still see what it is.
			if mi.mesh.surface_get_primitive_type(s) == Mesh.PRIMITIVE_LINES:
				var lm := ShaderMaterial.new()
				lm.shader = LINE
				lm.set_shader_parameter("line_color", LINE_COLOUR)
				mi.set_surface_override_material(s, lm)
				continue
			var src := mi.mesh.surface_get_material(s)
			var colour := Color(0.92, 0.82, 0.68)
			var is_edge := false
			if src is BaseMaterial3D:
				colour = (src as BaseMaterial3D).albedo_color
				is_edge = String(src.resource_name).ends_with("-edge")
			var mat := ShaderMaterial.new()
			mat.shader = WOOD
			mat.set_shader_parameter("base_color", colour)
			mat.set_shader_parameter("alpha", 1.0)
			# A sawn edge has no face grain to show -- what you would see there
			# is end grain, and drawing long lines across it would be a lie.
			mat.set_shader_parameter("show_grain", pinned and not is_edge)
			mi.set_surface_override_material(s, mat)
			mats.append(mat)
			colours.append(colour)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		base_colors[i] = colours
		shaders[i] = mats

## Transparency lives in the shader's alpha and nowhere else. Setting
## GeometryInstance3D.transparency as well would fade the part twice and a
## ghost would come out at 0.07, not 0.15.
## With more than one part selectable at a time, the list alone stops being
## enough to say which is which -- so the selection is tinted in the view too.
func _refresh_selection_look() -> void:
	const ACCENT := Color(0.541, 0.353, 0.169)
	for i in part_nodes.size():
		if i >= base_colors.size() or base_colors[i] == null: continue
		var on := selection.has(i)
		var mats: Array = shaders[i]
		var colours: Array = base_colors[i]
		for s in mats.size():
			var c: Color = colours[s]
			(mats[s] as ShaderMaterial).set_shader_parameter("base_color", c.lerp(ACCENT, 0.42) if on else c)

func _seen_through(i: int) -> bool:
	return see_through and context_parts.has(i)

## Swap the SHADER, not just the uniform.
##
## Opacity is a compile-time property of a material in Godot, so a part at full
## strength has to be on the opaque shader to write depth at all -- see the
## header of wood.gdshader for what it costs when it is not. Uniform values
## survive the swap because both shaders declare the same ones, so the part
## keeps its colour and its grain across it.
func _set_alpha(i: int, a: float) -> void:
	var solid := a >= 1.0
	for mat in shaders[i]:
		var m := mat as ShaderMaterial
		var want: Shader = WOOD if solid else WOOD_GHOST
		if m.shader != want:
			m.shader = want
		m.set_shader_parameter("alpha", a)

func _refresh_visibility() -> void:
	for i in part_nodes.size():
		var mi: MeshInstance3D = part_nodes[i]
		mi.visible = not hidden.has(i)
		# Ghost means translucent, not gone. Isolate is the one that hides,
		# and the two are different questions: "get this out of my way" and
		# "show me what is behind this".
		#
		# Scenery you are looking through takes the same 15% and the same full
		# strength edges. Reusing the ghost rather than inventing a second kind
		# of faint means a wall you are seeing past looks exactly like a part
		# you asked to see past, which is what it is.
		_set_alpha(i, 0.15 if (ghosted.has(i) or _seen_through(i)) else 1.0)
	_fill_part_list()

# ---- parts ---------------------------------------------------------------

func _fill_part_list() -> void:
	var keep := selection.duplicate()
	part_list.clear()
	var parts: Array = current.get("parts", [])
	for i in parts.size():
		var p: Dictionary = parts[i]
		var marks := ""
		if hidden.has(i): marks += " ·hidden"
		if ghosted.has(i): marks += " ·ghost"
		elif _seen_through(i): marks += " ·seen through"
		part_list.add_item("%s%s" % [String(p.get("label", "?")), marks])
	# Rebuilding the list drops its selection, so put it back rather than
	# making every hide or ghost also clear what you had picked.
	for i in keep:
		if i >= 0 and i < part_list.item_count:
			part_list.select(i, false)
	selection = keep

func _on_multi(_index: int, _selected: bool) -> void:
	selection.assign(part_list.get_selected_items())
	_refresh_selection_look()
	_describe_selection()
	_update_hud()

## One part: its size, its grain and its note. Several: what they have in
## common, because a list of five notes is not something anyone reads.
func _describe_selection() -> void:
	var parts: Array = current.get("parts", [])
	if selection.is_empty():
		note_label.text = "Click a part. Ctrl-click to add one, shift-click for a range."
		return
	if selection.size() == 1:
		var i: int = selection[0]
		if i < 0 or i >= parts.size():
			return
		var p: Dictionary = parts[i]
		var size: Array = p.get("sizeInches", [0, 0, 0])
		note_label.text = "[b]%s[/b]\n%s\n%s\n\n%s" % [
			String(p.get("label", "")),
			"%s  x  %s  x  %s in" % [_frac(size[0]), _frac(size[1]), _frac(size[2])],
			_grain_of(p),
			String(p.get("note", "")),
		]
		return
	var labels: Array[String] = []
	var mats := {}
	for i in selection:
		if i < 0 or i >= parts.size(): continue
		labels.append(String(parts[i].get("label", "?")))
		mats[String(parts[i].get("material", "?"))] = true
	note_label.text = "[b]%d parts selected[/b]\n%s\n\n%s" % [
		selection.size(),
		", ".join(mats.keys()),
		"• " + "\n• ".join(labels),
	]

## "not pinned" is a real answer, not a missing one: the cut list leaves grain
## open on every part nobody looks at so the nester can rotate it.
func _grain_of(p: Dictionary) -> String:
	var axes := ["across", "up", "deep"]
	var grain_axis: Variant = p.get("grainAxis", null)
	if grain_axis != null and int(grain_axis) >= 0 and int(grain_axis) < 3:
		return "grain runs %s" % axes[int(grain_axis)]
	return "not pinned — the nest may rotate it"

func _show_all() -> void:
	hidden.clear()
	ghosted.clear()
	_refresh_visibility()

## Everything that is not selected goes away. With several selected this is the
## useful one: two parts and the housing between them, nothing else in the way.
func _isolate() -> void:
	if selection.is_empty(): return
	hidden.clear()
	ghosted.clear()
	for i in part_nodes.size():
		if not selection.has(i):
			hidden[i] = true
	_refresh_visibility()

## Everything that is not selected goes translucent. Same question as isolate,
## asked the other way: keep the context, just stop it hiding the answer.
func _ghost_rest() -> void:
	if selection.is_empty(): return
	hidden.clear()
	ghosted.clear()
	for i in part_nodes.size():
		if not selection.has(i):
			ghosted[i] = true
	_refresh_visibility()

# ---- explode -------------------------------------------------------------

func _on_explode(v: float) -> void:
	exploding = v
	_apply_explode()
	_update_hud()

## The same offsets scripts/lib/parts3d.mjs computes, not an approximation of
## them: explodeUnit came out of the exporter as 0.55 * the model's longest
## dimension, in metres, so this is explode() to the last decimal.
func _apply_explode() -> void:
	var unit := float(current.get("explodeUnit", 0.0))
	var parts: Array = current.get("parts", [])
	for i in part_nodes.size():
		if i >= parts.size(): break
		var e: Array = parts[i].get("explode", [0, 0, 0])
		var off := Vector3(float(e[0]), float(e[1]), float(e[2])) * unit * exploding
		(part_nodes[i] as MeshInstance3D).position = rest[i] + off

# ---- camera --------------------------------------------------------------

func _view(az: float, el: float) -> void:
	orbit.azimuth = az
	orbit.elevation = el
	orbit.apply()
	_update_hud()

## The box around what is currently drawn. Returns a zero-size AABB when
## nothing is, so callers can test size rather than carry a "found any" flag.
func _merged_aabb(skip_hidden: bool) -> AABB:
	var box := AABB()
	var first := true
	for i in part_nodes.size():
		if skip_hidden and hidden.has(i): continue
		var mi: MeshInstance3D = part_nodes[i]
		var b := mi.global_transform * mi.get_aabb()
		box = b if first else box.merge(b)
		first = false
	return box

func _fit() -> void:
	var box := _merged_aabb(true)
	if box.size == Vector3.ZERO:
		return
	orbit.frame_aabb(box)

func _set_walking(on: bool) -> void:
	walk.current = on
	orbit.current = not on
	mode_button.text = "Back to orbit" if on else "Walk the room"
	if on:
		var box := _merged_aabb(false)
		if box.size != Vector3.ZERO:
			walk.place(box.get_center() + Vector3(0, 0, maxf(box.size.z, 1.0) * 1.5), 180.0)
	_update_hud()

# ---- chrome --------------------------------------------------------------

func _on_pick(i: int) -> void:
	var meta: Variant = picker.get_item_metadata(i)
	if meta is Dictionary:
		await _open(String(meta.get("id", "")))

func _step(d: int) -> void:
	var here := 0
	for i in flat.size():
		if String(flat[i].get("id", "")) == String(current.get("id", "")):
			here = i
	await _open(String(flat[wrapi(here + d, 0, flat.size())].get("id", "")))

func _update_hud() -> void:
	var shown := part_nodes.size() - hidden.size()
	hud.text = "%s · %d of %d parts%s · az %d° el %d° · exploded %d%%%s" % [
		String(current.get("label", "")), shown, part_nodes.size(),
		"" if selection.is_empty() else " · %d selected" % selection.size(),
		roundi(orbit.azimuth), roundi(orbit.elevation), roundi(exploding * 100),
		"  ·  walking" if walk.current else "",
	]

## Inches as a shop would write them, to the nearest 1/16.
func _frac(v: float) -> String:
	var whole := floori(v)
	var sixteenths := roundi((v - float(whole)) * 16.0)
	if sixteenths == 16:
		whole += 1
		sixteenths = 0
	if sixteenths == 0:
		return str(whole)
	var num := sixteenths
	var den := 16
	while num % 2 == 0:
		num /= 2
		den /= 2
	return "%d %d/%d" % [whole, num, den] if whole != 0 else "%d/%d" % [num, den]

func _unhandled_input(event: InputEvent) -> void:
	if walk.current:
		if walk.handle(event):
			return
	elif orbit.handle(event):
		_update_hud()
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var code: int = event.keycode
		if code >= KEY_1 and code <= KEY_8:
			var c: Dictionary = CORNERS[code - KEY_1]
			_view(c["az"], c["el"])
			return
		for f in FACES:
			if code == f["key"]:
				_view(f["az"], f["el"])
				return
		match code:
			KEY_G: _toggle(ghosted)
			KEY_H: _toggle(hidden)
			KEY_I: _isolate()
			KEY_E:
				explode_slider.value = 0.0 if exploding > 0.0 else 1.0
			KEY_V:
				# Not W: in walk mode W is forward, and a key that means two
				# things depending on where you are is a key you stop trusting.
				mode_button.button_pressed = not walk.current

## Toggle applies to everything selected, and uses the FIRST selected part to
## decide which way: a mixed selection should end up all-on, not inverted
## part by part, which is what a file manager does and what a hand expects.
func _toggle(set_of: Dictionary) -> void:
	if selection.is_empty(): return
	var turning_on := not set_of.has(selection[0])
	for i in selection:
		if turning_on: set_of[i] = true
		else: set_of.erase(i)
	_refresh_visibility()
