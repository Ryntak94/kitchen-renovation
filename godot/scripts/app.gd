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

const WOOD := preload("res://shaders/wood.gdshader")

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
var selected := -1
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
	for spec in [{ "rot": Vector3(-35.0, -40.0, 0.0), "e": 1.1 }, { "rot": Vector3(-20.0, 140.0, 0.0), "e": 0.45 }]:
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
	var left := VBoxContainer.new()
	left.custom_minimum_size = Vector2(260, 0)
	row.add_child(left)

	subtitle = Label.new()
	subtitle.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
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
	part_list.item_selected.connect(_on_part)
	left.add_child(part_list)

	# middle: the stage. Nothing in it -- the 3D world shows through.
	var stage := Control.new()
	stage.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	stage.mouse_filter = Control.MOUSE_FILTER_IGNORE
	row.add_child(stage)

	hud = Label.new()
	hud.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	hud.position = Vector2(12, -28)
	stage.add_child(hud)

	# right: views and controls
	var right := VBoxContainer.new()
	right.custom_minimum_size = Vector2(240, 0)
	row.add_child(right)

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
	note_label.text = "Click a part in the list."
	right.add_child(note_label)

func _heading(text: String) -> Label:
	var l := Label.new()
	l.text = text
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
		subtitle.text = "No models. Run: node scripts/build.mjs"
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
		subtitle.text = "Could not load %s" % id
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
	selected = -1
	_collect(root)
	_apply_materials()
	_fill_part_list()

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

# ---- look ----------------------------------------------------------------

func _apply_materials() -> void:
	shaders.resize(part_nodes.size())
	var parts: Array = current.get("parts", [])
	for i in part_nodes.size():
		var mi: MeshInstance3D = part_nodes[i]
		# Grain is only drawn where the cut list PINS it. On a part the nest may
		# rotate, the exporter claims no direction and neither does this.
		var pinned := i < parts.size() and parts[i].get("grainAxis", null) != null
		var mats: Array = []
		for s in mi.mesh.get_surface_count():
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
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		shaders[i] = mats

## Transparency lives in the shader's alpha and nowhere else. Setting
## GeometryInstance3D.transparency as well would fade the part twice and a
## ghost would come out at 0.07, not 0.15.
func _set_alpha(i: int, a: float) -> void:
	for mat in shaders[i]:
		(mat as ShaderMaterial).set_shader_parameter("alpha", a)

func _refresh_visibility() -> void:
	for i in part_nodes.size():
		var mi: MeshInstance3D = part_nodes[i]
		mi.visible = not hidden.has(i)
		# Ghost means translucent, not gone. Isolate is the one that hides,
		# and the two are different questions: "get this out of my way" and
		# "show me what is behind this".
		_set_alpha(i, 0.15 if ghosted.has(i) else 1.0)
	_fill_part_list()

# ---- parts ---------------------------------------------------------------

func _fill_part_list() -> void:
	var keep := selected
	part_list.clear()
	var parts: Array = current.get("parts", [])
	for i in parts.size():
		var p: Dictionary = parts[i]
		var marks := ""
		if hidden.has(i): marks += " ·hidden"
		if ghosted.has(i): marks += " ·ghost"
		part_list.add_item("%s%s" % [String(p.get("label", "?")), marks])
	if keep >= 0 and keep < part_list.item_count:
		part_list.select(keep)

func _on_part(i: int) -> void:
	selected = i
	var parts: Array = current.get("parts", [])
	if i < 0 or i >= parts.size():
		return
	var p: Dictionary = parts[i]
	var size: Array = p.get("sizeInches", [0, 0, 0])
	var axes := ["across", "up", "deep"]
	# "free" is a real answer, not a missing one: the cut list leaves grain open
	# on every part nobody looks at so the nester can rotate it.
	var grain_axis: Variant = p.get("grainAxis", null)
	var grain := "not pinned — the nest may rotate it"
	if grain_axis != null and int(grain_axis) >= 0 and int(grain_axis) < 3:
		grain = "grain runs %s" % axes[int(grain_axis)]
	note_label.text = "[b]%s[/b]\n%s\n%s\n\n%s" % [
		String(p.get("label", "")),
		"%s  x  %s  x  %s in" % [_frac(size[0]), _frac(size[1]), _frac(size[2])],
		grain,
		String(p.get("note", "")),
	]
	_update_hud()

func _show_all() -> void:
	hidden.clear()
	ghosted.clear()
	_refresh_visibility()

func _isolate() -> void:
	if selected < 0: return
	hidden.clear()
	ghosted.clear()
	for i in part_nodes.size():
		if i != selected:
			hidden[i] = true
	_refresh_visibility()

func _ghost_rest() -> void:
	if selected < 0: return
	hidden.clear()
	ghosted.clear()
	for i in part_nodes.size():
		if i != selected:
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
	hud.text = "%s · %d of %d parts · az %d° el %d° · exploded %d%%%s" % [
		String(current.get("label", "")), shown, part_nodes.size(),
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

func _toggle(set_of: Dictionary) -> void:
	if selected < 0: return
	if set_of.has(selected): set_of.erase(selected)
	else: set_of[selected] = true
	_refresh_visibility()
