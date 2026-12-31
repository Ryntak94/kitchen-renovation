extends Camera3D
class_name WalkCamera

## Standing in the room, at eye height, passing through anything.
##
## No collision and no character body on purpose: in a planning tool, walking
## THROUGH a cabinet to get where you want to look from is more useful than
## being stopped by one, and the alternative is a nav mesh and an afternoon
## wondering why you are stuck on a toe kick.
##
## Height is fixed rather than free-flown, because the question this camera
## answers -- what you see standing in your own kitchen -- is only answered
## from where your eyes actually are.

@export var eye_height := 1.65        # metres, about 5' 5"
@export var speed := 1.8              # metres a second
var yaw := 0.0
var pitch := 0.0
var _look := false

func _ready() -> void:
	projection = PROJECTION_PERSPECTIVE
	fov = 70.0
	near = 0.05
	far = 60.0

func place(at: Vector3, facing_yaw: float) -> void:
	global_position = Vector3(at.x, eye_height, at.z)
	yaw = facing_yaw
	pitch = 0.0
	_apply()

func _apply() -> void:
	rotation = Vector3(deg_to_rad(pitch), deg_to_rad(yaw), 0.0)
	global_position.y = eye_height

func handle(event: InputEvent) -> bool:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		_look = event.pressed
		return true
	if event is InputEventMouseMotion and _look:
		yaw = wrapf(yaw - event.relative.x * 0.2, -180.0, 180.0)
		pitch = clampf(pitch - event.relative.y * 0.2, -85.0, 85.0)
		_apply()
		return true
	return false

func _process(delta: float) -> void:
	if not current:
		return
	var move := Vector3.ZERO
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP): move.z -= 1.0
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN): move.z += 1.0
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT): move.x -= 1.0
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT): move.x += 1.0
	if move == Vector3.ZERO:
		return
	var fast := 2.5 if Input.is_key_pressed(KEY_SHIFT) else 1.0
	# Walking, so the look's pitch must not lift you off the floor.
	var flat := Basis(Vector3.UP, deg_to_rad(yaw))
	global_position += flat * move.normalized() * speed * fast * delta
	global_position.y = eye_height
