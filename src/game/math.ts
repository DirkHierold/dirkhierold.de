export interface Vector2 {
  x: number;
  y: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function distance(a: Vector2, b: Vector2): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function circleCollision(
  a: Vector2,
  radiusA: number,
  b: Vector2,
  radiusB: number
): boolean {
  return distance(a, b) < radiusA + radiusB;
}

export function randomRange(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

export function randomInt(min: number, max: number): number {
  return Math.floor(randomRange(min, max));
}

export function applyDeadzone(value: number, deadzone: number): number {
  if (Math.abs(value) < deadzone) {
    return 0;
  }
  return value;
}

/** A square or circular game object: x/y is the center, size the edge length or diameter. */
export interface Body extends Vector2 {
  size: number;
}

/** An axis-aligned rectangle: x/y is the top left corner. */
export interface Rect extends Vector2 {
  width: number;
  height: number;
}

export function squareOf({ x, y, size }: Body): Rect {
  return { x: x - size / 2, y: y - size / 2, width: size, height: size };
}

/** True if the rectangles share an area; touching edges do not count. */
export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** True if a round body overlaps a rectangle. */
export function circleHitsRect(circle: Body, rect: Rect): boolean {
  const nearest = {
    x: clamp(circle.x, rect.x, rect.x + rect.width),
    y: clamp(circle.y, rect.y, rect.y + rect.height),
  };
  return distance(circle, nearest) < circle.size / 2;
}

/** Keeps a body completely inside the bounds. */
export function keepInside(body: Body, bounds: Rect): void {
  const half = body.size / 2;
  body.x = clamp(body.x, bounds.x + half, bounds.x + bounds.width - half);
  body.y = clamp(body.y, bounds.y + half, bounds.y + bounds.height - half);
}

/** Moves a body by its velocity and lets it bounce off the bounds without losing speed. */
export function moveBouncing(body: Body & { vx: number; vy: number }, bounds: Rect, deltaTime: number): void {
  const x = body.x + body.vx * deltaTime;
  const y = body.y + body.vy * deltaTime;
  body.x = x;
  body.y = y;
  keepInside(body, bounds);
  if (body.x !== x) body.vx = Math.sign(body.x - x) * Math.abs(body.vx);
  if (body.y !== y) body.vy = Math.sign(body.y - y) * Math.abs(body.vy);
}
