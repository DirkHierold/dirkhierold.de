import { describe, expect, it } from 'vitest';

import { ARENA, PARCOURS, type Box, type Point } from '@/apps/balancly/levels';
import { BALL_RADIUS, judge, newEnemy, nextTarget, type Roller } from '@/apps/balancly/rules';
import { moveBouncing } from '@/game/math';

const arena = ARENA;
const field = arena.field!;
const ring: Point = { x: 0, y: 0, z: -4 };
const marbleAt = (x: number, z: number, y = BALL_RADIUS): Point => ({ x, y, z });
const enemyAt = (x: number, z: number): Roller => ({ x, y: z, size: BALL_RADIUS * 2, vx: 0, vy: 0 });

/** A point in the frame of a (possibly sloped) box: its centre at 0, its top face at y = size.y / 2. */
function local(point: Point, { center, slope = 0 }: Box): Point {
  const dy = point.y - center.y;
  const dz = point.z - center.z;
  return { x: point.x - center.x, y: dy * Math.cos(slope) + dz * Math.sin(slope), z: dz * Math.cos(slope) - dy * Math.sin(slope) };
}

const EPSILON = 1e-6;
const over = (point: Point, box: Box) => {
  const { x, z } = local(point, box);
  return Math.abs(x) <= box.size.x / 2 + EPSILON && Math.abs(z) <= box.size.z / 2 + EPSILON;
};

/** True if a point lies above the top face of a box. */
const above = (point: Point, box: Box) => over(point, box) && local(point, box).y >= box.size.y / 2 - EPSILON;
/** True if a point lies on the top face of a box. */
const onTop = (point: Point, box: Box) => over(point, box) && Math.abs(local(point, box).y - box.size.y / 2) < EPSILON;

describe('judge', () => {
  it('reports a ring reached when the marble rolls into it', () => {
    expect(judge(arena, marbleAt(0.5, -4.3), ring, [])).toBe('reached');
  });

  it('ignores a ring the marble is next to, above or below', () => {
    expect(judge(arena, marbleAt(1, -4), ring, [])).toBe('none');
    expect(judge(arena, marbleAt(0, -4, 3), ring, [])).toBe('none');
  });

  it('loses when the marble touches an enemy', () => {
    expect(judge(arena, marbleAt(2, 2), ring, [enemyAt(2.9, 2)])).toBe('lost');
    expect(judge(arena, marbleAt(2, 2), ring, [enemyAt(3.1, 2)])).toBe('none');
  });

  it('loses when the marble falls off', () => {
    expect(judge(PARCOURS, marbleAt(0, 0, -9), PARCOURS.target, [])).toBe('lost');
  });

  it('loses as soon as the marble drops well below the parcours route, however high it is', () => {
    const high = PARCOURS.route!.reduce((top, point) => (point.y > top.y ? point : top));
    expect(judge(PARCOURS, marbleAt(high.x, high.z, high.y + BALL_RADIUS), PARCOURS.target, [])).toBe('none');
    expect(judge(PARCOURS, marbleAt(high.x, high.z, high.y - 2), PARCOURS.target, [])).toBe('none');
    expect(judge(PARCOURS, marbleAt(high.x, high.z, high.y - 4), PARCOURS.target, [])).toBe('lost');
    expect(high.y - 4).toBeGreaterThan(PARCOURS.fallHeight);
  });
});

describe('arena spawns', () => {
  it('puts targets on the field and away from the marble', () => {
    const marble = marbleAt(0, 0);
    for (let i = 0; i < 200; i++) {
      const target = nextTarget(field, marble);
      expect(target.y).toBe(field.floorY);
      expect(Math.abs(target.x)).toBeLessThan(field.width / 2);
      expect(Math.abs(target.z)).toBeLessThan(field.height / 2);
      expect(Math.hypot(target.x, target.z)).toBeGreaterThanOrEqual(3);
    }
  });

  it('lets enemies bounce inside the field forever', () => {
    const enemy = newEnemy(field, marbleAt(0, 0));
    expect(Math.hypot(enemy.x, enemy.y)).toBeGreaterThanOrEqual(4);
    const speed = Math.hypot(enemy.vx, enemy.vy);
    for (let i = 0; i < 60 * 60; i++) moveBouncing(enemy, field, 1 / 60);
    expect(Math.abs(enemy.x)).toBeLessThanOrEqual(field.width / 2 - BALL_RADIUS);
    expect(Math.abs(enemy.y)).toBeLessThanOrEqual(field.height / 2 - BALL_RADIUS);
    expect(Math.hypot(enemy.vx, enemy.vy)).toBeCloseTo(speed);
  });
});

const LEVELS = [
  ['arena', ARENA],
  ['parcours', PARCOURS],
] as const;

describe.each(LEVELS)('level %s', (_, level) => {
  const floors = level.boxes.filter((box) => box.role !== 'wall');
  const walls = level.boxes.filter((box) => box.role === 'wall');

  it('starts the marble above a floor', () => {
    expect(floors.some((box) => box.role === 'floor' && above(level.spawn, box))).toBe(true);
  });

  it('puts the ring on a floor', () => {
    expect(floors.some((box) => box.role === 'floor' && onTop(level.target, box))).toBe(true);
  });

  it.runIf(level.route)('has solid ground along its whole route and no wall in the way', () => {
    for (const point of level.route ?? []) {
      expect(floors.some((box) => onTop(point, box)), `ground at ${JSON.stringify(point)}`).toBe(true);
      // The marble's centre rolls a ball's radius above the route; walls keep a ball's radius away from it.
      const lifted = { ...point, y: point.y + BALL_RADIUS };
      const blocked = walls.some(
        (wall) =>
          Math.abs(lifted.x - wall.center.x) < wall.size.x / 2 + BALL_RADIUS &&
          Math.abs(lifted.z - wall.center.z) < wall.size.z / 2 + BALL_RADIUS &&
          Math.abs(lifted.y - wall.center.y) < wall.size.y / 2 + BALL_RADIUS
      );
      expect(blocked, `wall at ${JSON.stringify(point)}`).toBe(false);
    }
  });
});

it('makes the parcours a long one', () => {
  const route = PARCOURS.route!;
  const length = route.slice(1).reduce((sum, point, i) => sum + Math.hypot(point.x - route[i]!.x, point.z - route[i]!.z), 0);
  expect(length).toBeGreaterThan(150);
});
