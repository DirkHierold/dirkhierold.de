import type { Rect } from '@/game/math';

export type Mode = 'arena' | 'parcours';
export const MODES: readonly Mode[] = ['arena', 'parcours'];

export type Point = { x: number; y: number; z: number };

/** Floors and ramps are rolled on, walls keep the ball in. */
export type BoxRole = 'floor' | 'ramp' | 'wall';

/** A solid box: `center` and full `size` in metres. A ramp rises by `slope` radians towards -z (the top of the 2D view). */
export type Box = { role: BoxRole; center: Point; size: Point; slope?: number };

export type Level = {
  boxes: Box[];
  /** Where the marble starts. */
  spawn: Point;
  /** Below this height the marble has fallen off. */
  fallHeight: number;
  /** The ring to roll into: the goal of the parcours, the first target in the arena. */
  target: Point;
  targetRadius: number;
  /** Arena only: the open floor where targets and enemies appear, as a rectangle on the floor plane (y = world z). */
  field?: Rect & { floorY: number };
};

const SLAB = 0.5;
const WALL_HEIGHT = 1.5;
const WALL_THICKNESS = 1;

/** A floor slab whose top surface lies at `top`. */
function floor(x: number, top: number, z: number, width: number, depth: number): Box {
  return { role: 'floor', center: { x, y: top - SLAB / 2, z }, size: { x: width, y: SLAB, z: depth } };
}

/** A wall standing on a surface at height `base`. */
function wall(x: number, base: number, z: number, width: number, depth: number): Box {
  return {
    role: 'wall',
    center: { x, y: base + WALL_HEIGHT / 2 - SLAB / 2, z },
    size: { x: width, y: WALL_HEIGHT + SLAB, z: depth },
  };
}

/** Walls on the left and right of a floor, plus at its back (+z) and/or front (-z) end. */
function walls(top: number, centerZ: number, width: number, depth: number, ends: { back?: boolean; front?: boolean }): Box[] {
  const side = width / 2 + WALL_THICKNESS / 2;
  const end = depth / 2 + WALL_THICKNESS / 2;
  const across = width + 2 * WALL_THICKNESS;
  return [
    wall(-side, top, centerZ, WALL_THICKNESS, depth),
    wall(side, top, centerZ, WALL_THICKNESS, depth),
    ...(ends.back ? [wall(0, top, centerZ + end, across, WALL_THICKNESS)] : []),
    ...(ends.front ? [wall(0, top, centerZ - end, across, WALL_THICKNESS)] : []),
  ];
}

/** A closed 6:8 floor: collect rings, dodge the enemies. */
function arena(): Level {
  const width = 12;
  const depth = 16;
  return {
    boxes: [floor(0, 0, 0, width, depth), ...walls(0, 0, width, depth, { back: true, front: true })],
    spawn: { x: 0, y: 1, z: 4 },
    fallHeight: -8,
    target: { x: 0, y: 0, z: -4 },
    targetRadius: 0.9,
    field: { x: -width / 2, y: -depth / 2, width, height: depth, floorY: 0 },
  };
}

/** Start platform → ramp up (away from the camera, -z) → raised goal platform. The ramp has no walls: roll off and it is over. */
function parcours(): Level {
  const startSize = 10;
  const rampWidth = 6;
  const rampLength = 12;
  const slope = (15 * Math.PI) / 180;
  const goalSize = 8;

  // The ramp's top surface starts slightly inside the start platform so there is no seam.
  const rampStartZ = -startSize / 2 + 0.3;
  const rampEnd = { y: Math.sin(slope) * rampLength, z: rampStartZ - Math.cos(slope) * rampLength };
  // Centre of the slab: middle of the top surface, half a slab down along the ramp's normal (0, cos, sin).
  const ramp: Box = {
    role: 'ramp',
    center: {
      x: 0,
      y: rampEnd.y / 2 - (Math.cos(slope) * SLAB) / 2,
      z: (rampStartZ + rampEnd.z) / 2 - (Math.sin(slope) * SLAB) / 2,
    },
    size: { x: rampWidth, y: SLAB, z: rampLength },
    slope,
  };
  const goalZ = rampEnd.z - goalSize / 2;

  return {
    boxes: [
      floor(0, 0, 0, startSize, startSize),
      ...walls(0, 0, startSize, startSize, { back: true }),
      ramp,
      floor(0, rampEnd.y, goalZ, goalSize, goalSize),
      ...walls(rampEnd.y, goalZ, goalSize, goalSize, { front: true }),
    ],
    spawn: { x: 0, y: 1, z: 2 },
    fallHeight: -8,
    target: { x: 0, y: rampEnd.y, z: goalZ - 1 },
    targetRadius: 1.5,
  };
}

export const LEVELS: Record<Mode, Level> = { arena: arena(), parcours: parcours() };
