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
  /** Parcours only: points along the middle of the path, on its surface (the tests check it has no gaps). */
  route?: Point[];
  /** Parcours only: the width of its narrowest piece, in metres. */
  narrowest?: number;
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

type Heading = 'forward' | 'left' | 'right';

/** Unit steps on the floor plane: forward is -z (away from the camera, the top of the 2D view). */
const FORWARD: Record<Heading, { x: number; z: number }> = {
  forward: { x: 0, z: -1 },
  left: { x: -1, z: 0 },
  right: { x: 1, z: 0 },
};
/** An uphill ramp's top surface starts this far inside the piece before it, so there is no seam (downhill it would stick out). */
const RAMP_OVERLAP = 0.3;
/** Points of the route lie this far apart (metres). */
const ROUTE_STEP = 0.5;

/**
 * Lays out a parcours piece by piece from a walled start platform: every piece starts where the last one
 * ended, so the route has no gaps. Straights and corners have no walls unless asked: roll off and it is over.
 */
class Path {
  private boxes: Box[] = [];
  private route: Point[] = [];
  private x = 0;
  private top = 0;
  private z: number;
  private heading: Heading = 'forward';
  private spawn: Point;
  private lowest = 0;
  private narrowest = Infinity;

  constructor(startSize: number) {
    this.boxes.push(floor(0, 0, 0, startSize, startSize), ...walls(0, 0, startSize, startSize, { back: true }));
    this.spawn = { x: 0, y: 1, z: startSize / 2 - 3 };
    this.z = -startSize / 2;
    this.routeFrom({ x: 0, z: this.spawn.z });
  }

  /** A straight floor, optionally with walls on both sides. */
  straight(length: number, width: number, { rails = false } = {}): this {
    this.piece(length, width);
    if (rails) {
      const side = width / 2 + WALL_THICKNESS / 2;
      this.wallAt(-side, length / 2, WALL_THICKNESS, length);
      this.wallAt(side, length / 2, WALL_THICKNESS, length);
    }
    this.advance(length);
    return this;
  }

  /** A square corner as wide as the path, then on to the left or right of the current heading. */
  turn(direction: 'left' | 'right', width: number): this {
    this.piece(width, width);
    this.advance(width / 2);
    const turns: Record<Heading, Heading> =
      direction === 'left'
        ? { forward: 'left', right: 'forward', left: 'left' }
        : { forward: 'right', left: 'forward', right: 'right' };
    if (turns[this.heading] === this.heading) throw new Error(`Cannot turn ${direction} from ${this.heading}`);
    this.heading = turns[this.heading];
    this.advance(width / 2);
    return this;
  }

  /** A ramp straight ahead (-z), up for positive degrees, down for negative ones. */
  ramp(length: number, width: number, degrees: number): this {
    if (this.heading !== 'forward') throw new Error('Ramps only run forward');
    const slope = (degrees * Math.PI) / 180;
    this.narrowest = Math.min(this.narrowest, width);
    const startZ = this.z + (slope > 0 ? RAMP_OVERLAP : 0);
    const end = { y: this.top + Math.sin(slope) * length, z: startZ - Math.cos(slope) * length };
    // Centre of the slab: middle of the top surface, half a slab down along the ramp's normal (0, cos, sin).
    this.boxes.push({
      role: 'ramp',
      center: {
        x: this.x,
        y: (this.top + end.y) / 2 - (Math.cos(slope) * SLAB) / 2,
        z: (startZ + end.z) / 2 - (Math.sin(slope) * SLAB) / 2,
      },
      size: { x: width, y: SLAB, z: length },
      slope,
    });
    const steps = Math.ceil(length / ROUTE_STEP);
    for (let i = 1; i <= steps; i++) {
      const along = (i / steps) * length;
      this.route.push({ x: this.x, y: this.top + Math.sin(slope) * along, z: startZ - Math.cos(slope) * along });
    }
    this.top = end.y;
    this.z = end.z;
    this.lowest = Math.min(this.lowest, this.top);
    return this;
  }

  /** The square goal platform, walled except where the path comes in, with the ring a little past its centre. */
  goal(size: number): Level {
    this.piece(size, size);
    const side = size / 2 + WALL_THICKNESS / 2;
    const across = size + 2 * WALL_THICKNESS;
    this.wallAt(-side, size / 2, WALL_THICKNESS, size);
    this.wallAt(side, size / 2, WALL_THICKNESS, size);
    this.wallAt(0, size + WALL_THICKNESS / 2, across, WALL_THICKNESS);
    this.advance(size / 2 + 1);
    return {
      boxes: this.boxes,
      spawn: this.spawn,
      fallHeight: this.lowest - 8,
      target: { x: this.x, y: this.top, z: this.z },
      targetRadius: 1.5,
      route: this.route,
      narrowest: this.narrowest,
    };
  }

  /** A floor ahead of the cursor: `along` in the heading, `across` to the sides. */
  private piece(along: number, across: number): void {
    this.narrowest = Math.min(this.narrowest, across);
    const step = FORWARD[this.heading];
    const center = { x: this.x + (step.x * along) / 2, z: this.z + (step.z * along) / 2 };
    const size = this.worldSize(along, across);
    this.boxes.push(floor(center.x, this.top, center.z, size.x, size.z));
  }

  /** A wall standing on the current level, `offset` to the right of the path and `ahead` in front of the cursor. */
  private wallAt(offset: number, ahead: number, across: number, along: number): void {
    const step = FORWARD[this.heading];
    // To the right of the heading: forward (-z) → +x, left (-x) → -z, right (+x) → +z.
    const right = { x: -step.z, z: step.x };
    const size = this.worldSize(along, across);
    this.boxes.push(
      wall(this.x + step.x * ahead + right.x * offset, this.top, this.z + step.z * ahead + right.z * offset, size.x, size.z)
    );
  }

  private worldSize(along: number, across: number): { x: number; z: number } {
    return this.heading === 'forward' ? { x: across, z: along } : { x: along, z: across };
  }

  private advance(distance: number): void {
    const step = FORWARD[this.heading];
    const from = { x: this.x, z: this.z };
    this.x += step.x * distance;
    this.z += step.z * distance;
    this.routeFrom(from);
  }

  /** Route points in a straight line from `from` to the cursor, on the current level. */
  private routeFrom(from: { x: number; z: number }): void {
    const steps = Math.max(1, Math.ceil(Math.hypot(this.x - from.x, this.z - from.z) / ROUTE_STEP));
    for (let i = 0; i <= steps; i++) {
      const share = i / steps;
      this.route.push({ x: from.x + (this.x - from.x) * share, y: this.top, z: from.z + (this.z - from.z) * share });
    }
  }
}

/** The parcours, from easy to hard: narrower paths, more corners, steeper ramps, ramps downhill. */
export const PARCOURS: readonly [Level, ...Level[]] = [
  // 1 · One ramp up.
  new Path(10).ramp(12, 6, 15).goal(8),
  // 2 · Narrow footbridges, straight ahead.
  new Path(8).straight(7, 4).ramp(9, 4, 12).straight(5, 3).goal(7),
  // 3 · The first bends: wider again, but they need steering.
  new Path(8).straight(5, 5, { rails: true }).turn('left', 5).straight(3, 5).turn('right', 5).ramp(8, 5, 12).goal(7),
  // 4 · Zigzag.
  new Path(8)
    .straight(3, 4)
    .turn('right', 4)
    .straight(3, 3.5)
    .turn('left', 3.5)
    .ramp(8, 3.5, 15)
    .turn('left', 3.5)
    .straight(3, 3)
    .turn('right', 3)
    .straight(4, 3)
    .goal(6),
  // 5 · Up and down.
  new Path(8)
    .ramp(8, 3, 18)
    .straight(3, 3)
    .ramp(6, 3, -15)
    .straight(3, 2.6)
    .turn('right', 2.6)
    .straight(3, 2.6)
    .turn('left', 2.6)
    .ramp(9, 2.6, 20)
    .goal(6),
  // 6 · Masterpiece: everything, on the narrowest paths.
  new Path(7)
    .straight(3, 3)
    .ramp(8, 2.4, 15)
    .turn('left', 2.4)
    .straight(3, 2.2)
    .turn('right', 2.2)
    .ramp(6, 2.2, -15)
    .straight(2, 2.2)
    .turn('right', 2.2)
    .straight(3, 2.2)
    .turn('left', 2.2)
    .ramp(8, 2.2, 20)
    .goal(6),
];

export const ARENA = arena();
