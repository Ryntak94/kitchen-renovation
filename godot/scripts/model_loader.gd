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

## Set when something goes wrong, so the app can SHOW it. Everything in here
## used to report through push_error, which on the web means the browser
## console -- so a failed load looked exactly like an empty catalogue, and the
## page just sat there with nothing in the picker and nothing to explain why.
var last_error := ""

var _base := ""
var _http: HTTPRequest = null

func _ready() -> void:
	if OS.has_feature("web"):
		_http = HTTPRequest.new()
		# accept_gzip OFF, and this is not a tuning choice.
		#
		# Left on, HTTPRequest advertises gzip, GitHub Pages obliges for the
		# JSON and the GLBs, and Godot then fails to inflate what comes back:
		#
		#   ERROR: Condition "err != 0 && err != 1" is true. Returning: FAILED
		#      at: _process (core/io/stream_peer_gzip.cpp:118)
		#
		# The body arrives empty, the index parses to nothing, and the viewer
		# comes up with an empty picker and no idea why. Asking for identity
		# costs bandwidth on a 50 KB model and buys a build that works on a
		# host that compresses -- which every real host does. It is also why
		# this never showed up locally: scripts/serve.mjs compresses nothing,
		# so the same export works on localhost and fails on Pages.
		_http.accept_gzip = false
		add_child(_http)
		_base = _web_base()
	else:
		# In the editor and in a desktop build, read them off disk. This is the
		# path a local editor run takes, which is why it can be working while
		# the exported build is not: they do not share a line of code.
		_base = ProjectSettings.globalize_path("res://").path_join("../site/models/").simplify_path()

## The models' base URL, tried three ways. The shell sets the first; the other
## two are there so a stale or custom shell still resolves rather than failing
## into an empty picker.
func _web_base() -> String:
	var tries := [
		"window.KITCHEN_MODELS || ''",
		"new URL('../models/', window.location.href).href",
		"new URL('models/', window.location.origin + window.location.pathname).href",
	]
	for code in tries:
		var got: Variant = JavaScriptBridge.eval(code, true)
		if got != null:
			var url := String(got)
			if url.begins_with("http"):
				return url
	last_error = "Could not work out where the models are: JavaScriptBridge returned nothing usable."
	return ""

## Where this build is looking for models. Shown in the app when a load fails,
## because "which URL did it actually try" is the first question and used to be
## unanswerable without opening the browser console.
func base_url() -> String:
	return _base

## Raw bytes for one file in site/models/. Awaits on the web.
func fetch(name: String) -> PackedByteArray:
	if _http == null:
		var path := _base.path_join(name)
		if not FileAccess.file_exists(path):
			last_error = "No %s. Run: node scripts/build.mjs" % path
			push_error(last_error)
			return PackedByteArray()
		return FileAccess.get_file_as_bytes(path)

	if _base.is_empty():
		return PackedByteArray()
	var err := _http.request(_base + name)
	if err != OK:
		last_error = "Could not request %s%s: %s" % [_base, name, error_string(err)]
		push_error(last_error)
		return PackedByteArray()
	var res: Array = await _http.request_completed
	var result: int = res[0]
	var code: int = res[1]
	if result != HTTPRequest.RESULT_SUCCESS:
		last_error = "%s%s failed before any reply (result %d)" % [_base, name, result]
		push_error(last_error)
		return PackedByteArray()
	if code != 200:
		last_error = "%s%s came back HTTP %d" % [_base, name, code]
		push_error(last_error)
		return PackedByteArray()
	return res[3]

## The picker's contents: groups of models, as scripts/export3d.mjs wrote them.
func load_index() -> Dictionary:
	var bytes := await fetch("index.json")
	if bytes.is_empty():
		return {}
	var parsed: Variant = JSON.parse_string(bytes.get_string_from_utf8())
	if not parsed is Dictionary:
		last_error = "index.json came back but did not parse as JSON"
		return {}
	return parsed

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
