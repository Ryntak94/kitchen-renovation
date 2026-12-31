extends Node
class_name ModelLoader

## Fetches the models the Node build step writes into site/models/.
##
## The GLBs are loaded at RUNTIME rather than imported into the project. That
## is the whole point: rebuilding the plan rewrites site/models/ and this app
## picks the change up on reload, with no Godot re-export. The app is a
## viewer; the geometry stays owned by scripts/lib/parts3d.mjs.
##
## Per-part information comes from the .json sidecar beside each .glb, not from
## glTF node extras -- the sidecar is checked against the GLB by
## scripts/test-gltf.mjs, and it does not change meaning when the engine
## changes how it imports extras.

var _base := ""
var _http: HTTPRequest = null

func _ready() -> void:
	if OS.has_feature("web"):
		_http = HTTPRequest.new()
		add_child(_http)
		# The export is served at site/viewer/, the models at site/models/.
		_base = str(JavaScriptBridge.eval("new URL('../models/', window.location.href).href", true))
	else:
		# In the editor and in a desktop build, read them off disk.
		_base = ProjectSettings.globalize_path("res://").path_join("../site/models/").simplify_path()

func base_url() -> String:
	return _base

## Raw bytes for one file in site/models/. Awaits on the web.
func fetch(name: String) -> PackedByteArray:
	if _http == null:
		var path := _base.path_join(name)
		if not FileAccess.file_exists(path):
			push_error("No %s. Run: node scripts/build.mjs" % path)
			return PackedByteArray()
		return FileAccess.get_file_as_bytes(path)

	var err := _http.request(_base + name)
	if err != OK:
		push_error("Could not request %s: %s" % [name, error_string(err)])
		return PackedByteArray()
	var res: Array = await _http.request_completed
	var code: int = res[1]
	if code != 200:
		push_error("%s came back %d" % [name, code])
		return PackedByteArray()
	return res[3]

## The picker's contents: groups of models, as scripts/export3d.mjs wrote them.
func load_index() -> Dictionary:
	var bytes := await fetch("index.json")
	if bytes.is_empty():
		return {}
	var parsed: Variant = JSON.parse_string(bytes.get_string_from_utf8())
	return parsed if parsed is Dictionary else {}

## One model: its scene root, and the sidecar describing its parts.
## Returns {} if either half is missing, so callers can report rather than crash.
func load_model(item: Dictionary) -> Dictionary:
	var glb := await fetch(String(item.get("file", "")))
	if glb.is_empty():
		return {}
	var meta_bytes := await fetch(String(item.get("meta", "")))
	var meta: Variant = JSON.parse_string(meta_bytes.get_string_from_utf8()) if not meta_bytes.is_empty() else null

	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	var err := doc.append_from_buffer(glb, "", state)
	if err != OK:
		push_error("%s will not parse: %s" % [item.get("file"), error_string(err)])
		return {}
	var root := doc.generate_scene(state)
	if root == null:
		return {}
	return { "root": root, "meta": meta if meta is Dictionary else {} }
