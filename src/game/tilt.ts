type Vector3 = { x: number; y: number; z: number };

const RADIANS = Math.PI / 180;
const FLAT: Vector3 = { x: 0, y: 0, z: -1 };

const dot = (a: Vector3, b: Vector3) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: Vector3, b: Vector3): Vector3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});

/** The direction of gravity in device coordinates (x right, y to the top edge, z out of the screen). */
export function gravityFromOrientation(beta: number, gamma: number): Vector3 {
  const b = beta * RADIANS;
  const g = gamma * RADIANS;
  return { x: Math.cos(b) * Math.sin(g), y: -Math.sin(b), z: -Math.cos(b) * Math.cos(g) };
}

/** A rotation as Rodrigues parameters: unit axis plus cosine and sine of the angle. */
type Rotation = { axis: Vector3; cos: number; sin: number };

/** The shortest rotation that turns the unit vector `from` into `FLAT`. */
function rotationToFlat(from: Vector3): Rotation {
  const axis = cross(from, FLAT);
  const sin = Math.hypot(axis.x, axis.y, axis.z);
  const cos = dot(from, FLAT);
  if (sin < 1e-6) {
    // Already flat, or exactly upside down: any axis in the screen plane will do.
    return { axis: { x: 1, y: 0, z: 0 }, cos, sin: 0 };
  }
  return { axis: { x: axis.x / sin, y: axis.y / sin, z: axis.z / sin }, cos, sin };
}

function rotate(v: Vector3, { axis: k, cos, sin }: Rotation): Vector3 {
  const kxv = cross(k, v);
  const kv = dot(k, v) * (1 - cos);
  return {
    x: v.x * cos + kxv.x * sin + k.x * kv,
    y: v.y * cos + kxv.y * sin + k.y * kv,
    z: v.z * cos + kxv.z * sin + k.z * kv,
  };
}

const asinDegrees = (value: number) => Math.asin(Math.max(-1, Math.min(1, value))) / RADIANS;

/**
 * Device tilt relative to a rest position, so a game can be played sitting or lying down.
 * Works with the direction of gravity instead of subtracting angles, which would break
 * when the phone is held upright (gamma jumps near beta 90°) or overhead.
 * Held flat as rest position, the result equals the raw gamma/beta of `deviceorientation`.
 */
export class TiltReference {
  private rest: Rotation | null = null;

  /** The next measurement becomes the rest position (call at game start). */
  reset(): void {
    this.rest = null;
  }

  /** Tilt in degrees: x positive = right edge down, y positive = bottom edge down. */
  tilt(beta: number, gamma: number): { x: number; y: number } {
    const gravity = gravityFromOrientation(beta, gamma);
    this.rest ??= rotationToFlat(gravity);
    const relative = rotate(gravity, this.rest);
    return { x: asinDegrees(relative.x), y: asinDegrees(-relative.y) };
  }
}
