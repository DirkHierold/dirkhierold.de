import { describe, expect, it } from 'vitest';

import { LEVELS, MODES, type Box, type Point } from '@/apps/balancly/levels';
import { BALL_RADIUS, judge, newEnemy, nextTarget, type Roller } from '@/apps/balancly/rules';
import { moveBouncing } from '@/game/math';

const arena = LEVELS.arena;
const field = arena.field!;
const ring: Point = { x: 0, y: 0, z: -4 };
const marbleAt = (x: number, z: number, y = BALL_RADIUS): Point => ({ x, y, z });
const enemyAt = (x: number, z: number): Roller => ({ x, y: z, size: BALL_RADIUS * 2, vx: 0, vy: 0 });

/** True if a point lies above the top face of a flat box. */
const above = (point: Point, box: Box) =>
  !box.slope &&
  Math.abs(point.x - box.center.x) <= box.size.x / 2 &&
  Math.abs(point.z - box.center.z) <= box.size.z / 2 &&
  point.y >= box.center.y + box.size.y / 2 - 1e-9;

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
    expect(judge(LEVELS.parcours, marbleAt(0, 0, -9), LEVELS.parcours.target, [])).toBe('lost');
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

describe.each(MODES)('level %s', (mode) => {
  const level = LEVELS[mode];
  const floors = level.boxes.filter((box) => box.role === 'floor');

  it('starts the marble above a floor', () => {
    expect(floors.some((box) => above(level.spawn, box))).toBe(true);
  });

  it('puts the ring on a floor', () => {
    expect(floors.some((box) => above(level.target, box))).toBe(true);
  });
});

it('connects the parcours ramp flush with the goal platform', () => {
  const ramp = LEVELS.parcours.boxes.find((box) => box.role === 'ramp')!;
  const slope = ramp.slope!;
  // Uphill end of the ramp's top surface: from the centre half a slab up the normal, half the length towards -z.
  const topY = ramp.center.y + (Math.cos(slope) * ramp.size.y) / 2 + (Math.sin(slope) * ramp.size.z) / 2;
  expect(topY).toBeCloseTo(LEVELS.parcours.target.y);
});
