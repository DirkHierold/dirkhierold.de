import { distance, randomRange, type Body, type Rect, type Vector2 } from '@/game/math';
import type { Level, Point } from '@/apps/balancly/levels';

export const BALL_RADIUS = 0.5;
/** Holes in a labyrinth are a little wider than the marble, so it drops through. */
export const HOLE_RADIUS = 0.6;
/** A caught marble is held over its hole until it is this far below the floor. */
const HOLE_DEPTH = 2;
/** How far above or below the ring the marble may be and still count as inside. */
const RING_HEIGHT_TOLERANCE = 1.5;
/** On a parcours, the marble has fallen off once it is this far below the nearest point of the route. */
const FALL_DEPTH = 3;
/** New targets keep this distance to the marble, new enemies a little more. */
const TARGET_DISTANCE = 3;
const ENEMY_DISTANCE = 4;
const ENEMY_SPEED = { min: 1, max: 2.5 };

/** A ball rolling on the floor plane: x → world x, y → world z. */
export type Roller = Body & { vx: number; vy: number };

export type Verdict = 'none' | 'reached' | 'lost';

/** What happened this frame: fell off or touched an enemy (lost), or rolled into the ring (reached). */
export function judge(level: Level, marble: Point, ring: Point, enemies: readonly Roller[]): Verdict {
  if (marble.y < level.fallHeight || belowRoute(level, marble)) return 'lost';
  const onFloor = { x: marble.x, y: marble.z };
  if (enemies.some((enemy) => distance(onFloor, enemy) < BALL_RADIUS + enemy.size / 2)) return 'lost';
  const inRing =
    Math.abs(marble.y - ring.y) < RING_HEIGHT_TOLERANCE && distance(onFloor, { x: ring.x, y: ring.z }) < level.targetRadius;
  return inRing ? 'reached' : 'none';
}

/**
 * The hole the marble is caught by: one its centre is over, while it is still at the floor. A real board
 * would let a fast ball jump a hole; this one never does, so a hole on the way always counts.
 */
export function holeUnder({ holes }: Level, marble: Point): Point | null {
  return holes?.find((hole) => marble.y > hole.y - HOLE_DEPTH && Math.hypot(marble.x - hole.x, marble.z - hole.z) < HOLE_RADIUS) ?? null;
}

/** True if the marble is far below the route point it is nearest to on the floor plane. */
function belowRoute({ route }: Level, marble: Point): boolean {
  if (!route?.length) return false;
  let nearest = route[0];
  let best = Infinity;
  for (const point of route) {
    const gap = (point.x - marble.x) ** 2 + (point.z - marble.z) ** 2;
    if (gap < best) {
      best = gap;
      nearest = point;
    }
  }
  return nearest !== undefined && marble.y < nearest.y - FALL_DEPTH;
}

/** A random spot on the field, away from `avoid` and a ball's radius off the walls. */
export function spawnPoint(field: Rect, avoid: Vector2, minDistance: number): Vector2 {
  const margin = BALL_RADIUS * 2;
  let spot: Vector2 = { x: 0, y: 0 };
  // Give up after a few tries rather than loop forever on a field too small for the distance.
  for (let attempt = 0; attempt < 50; attempt++) {
    spot = {
      x: randomRange(field.x + margin, field.x + field.width - margin),
      y: randomRange(field.y + margin, field.y + field.height - margin),
    };
    if (distance(spot, avoid) >= minDistance) break;
  }
  return spot;
}

/** The next ring position in the arena. */
export function nextTarget(field: Rect & { floorY: number }, marble: Point): Point {
  const spot = spawnPoint(field, { x: marble.x, y: marble.z }, TARGET_DISTANCE);
  return { x: spot.x, y: field.floorY, z: spot.y };
}

/** A new enemy rolling in a random direction, not right next to the marble. */
export function newEnemy(field: Rect, marble: Point): Roller {
  const spot = spawnPoint(field, { x: marble.x, y: marble.z }, ENEMY_DISTANCE);
  const speed = randomRange(ENEMY_SPEED.min, ENEMY_SPEED.max);
  const angle = randomRange(0, Math.PI * 2);
  return { ...spot, size: BALL_RADIUS * 2, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed };
}
