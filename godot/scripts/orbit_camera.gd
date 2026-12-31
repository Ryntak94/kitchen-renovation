extends Camera3D
class_name OrbitCamera

## Orbit on a sphere around whatever is being looked at.
##
## A viewing direction has two degrees of freedom, not three. The third is
## roll, which only spins the picture and tells you nothing new about the
## part, so the room's up stays up and what varies is azimuth and elevation --
## the same convention as scripts/lib/views3d.mjs, and the same preset angles,
## so "front right, above" means the same thing in both.

var azimuth := 35.0        # degrees around the vertical axis; 0 faces the front
var elevation := 25.0      # degrees above the horizon
var distance := 2.0        # metres
var target := Vector3.ZERO
var pan := Vector2.ZERO

var _dragging := false
var _panning := false

func apply() -> void:
	var az := deg_to_rad(azimuth)
	var el := deg_to_rad(clampf(elevation, -89.9, 89.9))
	var dir := Vector3(sin(az) * cos(el), sin(el), cos(az) * cos(el))
	var up := Vector3.UP
	var right := dir.cross(up).normalized()
	if right.length() < 0.001:
		right = Vector3.RIGHT
	var screen_up := right.cross(dir).normalized()
	var centre := target + right * pan.x + screen_up * pan.y
	global_position = centre + dir * distance
	look_at(centre, Vector3.UP)
	if projection == PROJECTION_ORTHOGONAL:
		size = distance

## Frame a bounding box with a little air around it.
func frame_aabb(box: AABB) -> void:
	target = box.get_center()
	pan = Vector2.ZERO
	var longest := maxf(box.size.x, maxf(box.size.y, box.size.z))
	distance = maxf(longest * 1.6, 0.15)
	near = maxf(distance * 0.001, 0.001)
	far = distance * 10.0 + 10.0
	apply()

func handle(event: InputEvent) -> bool:
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_LEFT:
			_dragging = event.pressed
			_panning = event.pressed and event.shift_pressed
			return true
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			distance = maxf(distance * 0.9, 0.05)
			apply(); return true
		if event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			distance = minf(distance * 1.1, 200.0)
			apply(); return true
	elif event is InputEventMouseMotion and _dragging:
		if _panning:
			pan -= Vector2(event.relative.x, -event.relative.y) * distance * 0.0015
		else:
			azimuth = wrapf(azimuth - event.relative.x * 0.4, -180.0, 180.0)
			elevation = clampf(elevation + event.relative.y * 0.4, -89.9, 89.9)
		apply(); return true
	return false
