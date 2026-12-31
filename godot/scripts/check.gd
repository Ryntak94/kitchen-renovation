extends SceneTree

## Headless check: does Godot actually read what the Node exporter writes?
##
##   godot --headless --path godot --script res://scripts/check.gd
##
## scripts/test-gltf.mjs already proves the GLBs are correct glTF, by parsing
## them back out in Node. What it cannot prove is that THIS ENGINE accepts
## them -- a valid file an importer rejects is still a broken viewer. So this
## runs the real GLTFDocument over every model in the index and checks the
## scene it generates against the sidecar the app pairs with it.
##
## Synchronous on purpose: FileAccess and GLTFDocument both are, so there is no
## await here and nothing to race.

func _initialize() -> void:
	var dir := ProjectSettings.globalize_path("res://").path_join("../site/models/").simplify_path()
	var failures := 0
	var fail := func(what: String, why: String) -> void:
		printerr("  FAIL  %s: %s" % [what, why])
		failures += 1

	if not FileAccess.file_exists(dir.path_join("index.json")):
		printerr("No %s. Run: node scripts/build.mjs" % dir.path_join("index.json"))
		quit(1)
		return

	var index: Variant = JSON.parse_string(FileAccess.get_file_as_string(dir.path_join("index.json")))
	if not index is Dictionary:
		printerr("index.json did not parse")
		quit(1)
		return

	var models := 0
	var meshes := 0
	var tris := 0
	var lines := 0

	for group in index.get("groups", []):
		for item in group.get("items", []):
			var id := String(item.get("id", "?"))
			var glb_path := dir.path_join(String(item.get("file", "")))
			var meta_path := dir.path_join(String(item.get("meta", "")))
			if not FileAccess.file_exists(glb_path):
				fail.call(id, "index lists %s and it is not there" % item.get("file"))
				continue

			var doc := GLTFDocument.new()
			var state := GLTFState.new()
			var err := doc.append_from_buffer(FileAccess.get_file_as_bytes(glb_path), "", state)
			if err != OK:
				fail.call(id, "GLTFDocument rejected it: %s" % error_string(err))
				continue
			var root := doc.generate_scene(state)
			if root == null:
				fail.call(id, "parsed but generated no scene")
				continue

			var found: Array[MeshInstance3D] = []
			_collect(root, found)
			var meta: Variant = JSON.parse_string(FileAccess.get_file_as_string(meta_path))
			if not meta is Dictionary:
				fail.call(id, "sidecar %s did not parse" % item.get("meta"))
				root.free()
				continue

			var want: int = int(item.get("parts", 0))
			if found.size() != want:
				fail.call(id, "index says %d parts, the scene has %d mesh instances" % [want, found.size()])
			var listed: Array = meta.get("parts", [])
			if listed.size() != found.size():
				fail.call(id, "sidecar lists %d parts, the scene has %d" % [listed.size(), found.size()])
			else:
				# The app pairs scene node i with sidecar part i. If that order
				# ever drifts, every label and every explode vector lands on the
				# wrong part and nothing looks broken.
				for i in found.size():
					if found[i].name != String(listed[i].get("label", "")):
						fail.call(id, "node %d is \"%s\", sidecar says \"%s\"" % [i, found[i].name, listed[i].get("label")])
						break

			for mi in found:
				meshes += 1
				if mi.mesh == null or mi.mesh.get_surface_count() == 0:
					fail.call(id, "\"%s\" came through with no surfaces" % mi.name)
					continue
				var has_lines := false
				for s in mi.mesh.get_surface_count():
					var arrays := mi.mesh.surface_get_arrays(s)
					var verts: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
					var idx: PackedInt32Array = arrays[Mesh.ARRAY_INDEX]
					var kind: int = mi.mesh.surface_get_primitive_type(s)
					if verts.is_empty():
						fail.call(id, "\"%s\" surface %d has no vertices" % [mi.name, s])
					var mat := mi.mesh.surface_get_material(s)
					if mat == null:
						fail.call(id, "\"%s\" surface %d has no material" % [mi.name, s])

					# The line work comes in as its own PRIMITIVE_LINES surface,
					# with no UVs and two indices a segment. Whether glTF's LINES
					# mode survives this importer at all is the thing being
					# checked -- a dropped surface here means no edges, and a
					# shelf inside a cabinet becomes invisible.
					if kind == Mesh.PRIMITIVE_LINES:
						has_lines = true
						if idx.size() % 2 != 0:
							fail.call(id, "\"%s\" line surface has %d indices" % [mi.name, idx.size()])
						lines += idx.size() / 2
						continue
					if kind != Mesh.PRIMITIVE_TRIANGLES:
						fail.call(id, "\"%s\" surface %d is primitive type %d" % [mi.name, s, kind])
						continue
					var uvs: PackedVector2Array = arrays[Mesh.ARRAY_TEX_UV]
					if uvs.is_empty():
						fail.call(id, "\"%s\" surface %d lost its UVs, so grain cannot be drawn" % [mi.name, s])
					if idx.size() % 3 != 0:
						fail.call(id, "\"%s\" surface %d has %d indices" % [mi.name, s, idx.size()])
					tris += idx.size() / 3
				if not has_lines:
					fail.call(id, "\"%s\" came through with no line surface" % mi.name)

			models += 1
			root.free()

	print("%d models · %d mesh instances · %d triangles · %d line segments, through Godot's own importer" % [models, meshes, tris, lines])
	if failures > 0:
		printerr("\n%d failure(s)." % failures)
		quit(1)
		return
	print("Godot reads the exported models. OK.")
	quit(0)

func _collect(node: Node, out: Array[MeshInstance3D]) -> void:
	if node is MeshInstance3D:
		out.append(node)
	for child in node.get_children():
		_collect(child, out)
