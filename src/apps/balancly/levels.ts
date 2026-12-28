import type { Rect } from '@/game/math';

export type Mode = 'arena' | 'parcours' | 'labyrinth';
export const MODES: readonly Mode[] = ['arena', 'parcours', 'labyrinth'];

/** The labyrinth's boards, from easy to hard. */
export type Board = 'easy' | 'medium' | 'hard';
export const BOARDS: readonly Board[] = ['easy', 'medium', 'hard'];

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
  /** Parcours and labyrinth: points along the middle of the path, on its surface (the tests check it has no gaps). */
  route?: Point[];
  /** Labyrinth only: the route is drawn on the floor as a dashed line to follow. */
  showRoute?: boolean;
  /** Labyrinth only: centres of the round holes in the floor (radius `HOLE_RADIUS`), on its surface. */
  holes?: Point[];
};

const SLAB = 0.5;
const WALL_HEIGHT = 1.5;
const WALL_THICKNESS = 1;

/** A floor slab whose top surface lies at `top`. */
function floor(x: number, top: number, z: number, width: number, depth: number): Box {
  return { role: 'floor', center: { x, y: top - SLAB / 2, z }, size: { x: width, y: SLAB, z: depth } };
}

/** A wall standing on a surface at height `base`. */
function wall(x: number, base: number, z: number, width: number, depth: number, height = WALL_HEIGHT): Box {
  return {
    role: 'wall',
    center: { x, y: base + height / 2 - SLAB / 2, z },
    size: { x: width, y: height + SLAB, z: depth },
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
    };
  }

  /** A floor ahead of the cursor: `along` in the heading, `across` to the sides. */
  private piece(along: number, across: number): void {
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

/** A short walled platform between two sections, to catch your breath. */
const rest = (path: Path, width: number) => path.straight(4, width, { rails: true });

/**
 * One long parcours, from easy to hard like a Geometry Dash level: wide ramps first, then narrow footbridges,
 * bends, zigzags, ramps up and down, and at last everything on the narrowest paths.
 */
function parcours(): Level {
  const path = new Path(10);
  // 1 · One wide ramp up.
  path.ramp(12, 6, 15);
  rest(path, 6);
  // 2 · Narrow footbridges, straight ahead.
  path.straight(7, 4).ramp(9, 4, 12).straight(5, 3);
  rest(path, 5);
  // 3 · The first bends.
  path.straight(3, 5).turn('left', 5).straight(3, 5).turn('right', 5).ramp(8, 5, 12);
  rest(path, 5);
  // 4 · Zigzag.
  path.straight(3, 4).turn('right', 4).straight(3, 3.5).turn('left', 3.5).ramp(8, 3.5, 15);
  path.turn('left', 3.5).straight(3, 3).turn('right', 3).straight(4, 3);
  rest(path, 5);
  // 5 · Up and down.
  path.ramp(8, 3, 18).straight(3, 3).ramp(6, 3, -15).straight(3, 2.6);
  path.turn('right', 2.6).straight(3, 2.6).turn('left', 2.6).ramp(9, 2.6, 20);
  rest(path, 5);
  // 6 · Everything at once, on the narrowest paths.
  path.straight(3, 3).ramp(8, 2.4, 15).turn('left', 2.4).straight(3, 2.2).turn('right', 2.2);
  path.ramp(6, 2.2, -15).straight(2, 2.2).turn('right', 2.2).straight(3, 2.2).turn('left', 2.2).ramp(8, 2.2, 20);
  return path.goal(8);
}

/** Labyrinth boards are drawn in cells of this size (metres). */
const CELL = 0.5;
/** Labyrinth walls are low, like the wooden ledges of a tilt maze. */
const LABYRINTH_WALL_HEIGHT = 0.8;
/** Waypoints of the route in their order: S, then 1–9 and a–z, then the goal G. */
const WAYPOINTS = 'S123456789abcdefghijklmnopqrstuvwxyzG';

/**
 * A labyrinth board, drawn as text in cells of 0.5 × 0.5 m, top line away from the camera (-z):
 * `#` wall · `O` centre of a hole · `S` start · `1`–`9`, `a`–`z` waypoints of the route · `G` goal · `.` floor.
 * The route runs in straight lines from S over the waypoints to G and is drawn on the board to follow;
 * the tests check it keeps clear of walls and holes.
 */
function labyrinth(map: readonly string[]): Level {
  const width = map[0]!.length;
  const depth = map.length;
  if (map.some((line) => line.length !== width)) throw new Error('Labyrinth lines differ in length');
  const at = (row: number, column: number): Point => ({
    x: (column + 0.5 - width / 2) * CELL,
    y: 0,
    z: (row + 0.5 - depth / 2) * CELL,
  });

  const boxes: Box[] = [floor(0, 0, 0, width * CELL, depth * CELL)];
  // Runs of # in a line become one wall; runs with the same columns in the lines below join it.
  let open = new Map<string, { row: number; from: number; to: number }>();
  const close = ({ row, from, to }: { row: number; from: number; to: number }, endRow: number) => {
    const first = at(row, from);
    const last = at(endRow, to);
    boxes.push(
      wall((first.x + last.x) / 2, 0, (first.z + last.z) / 2, (to - from + 1) * CELL, (endRow - row + 1) * CELL, LABYRINTH_WALL_HEIGHT)
    );
  };
  map.forEach((line, row) => {
    const next = new Map<string, { row: number; from: number; to: number }>();
    for (const run of line.matchAll(/#+/g)) {
      const key = `${run.index}-${run.index + run[0].length - 1}`;
      next.set(key, open.get(key) ?? { row, from: run.index, to: run.index + run[0].length - 1 });
    }
    for (const [key, run] of open) if (!next.has(key)) close(run, row - 1);
    open = next;
  });
  for (const run of open.values()) close(run, depth - 1);

  const holes: Point[] = [];
  const waypoints: { order: number; point: Point }[] = [];
  map.forEach((line, row) =>
    [...line].forEach((cell, column) => {
      if (cell === 'O') holes.push(at(row, column));
      else if (WAYPOINTS.includes(cell)) waypoints.push({ order: WAYPOINTS.indexOf(cell), point: at(row, column) });
    })
  );
  const points = waypoints.sort((a, b) => a.order - b.order).map(({ point }) => point);
  const start = points[0];
  const goal = points.at(-1);
  if (!start || !goal || start === goal) throw new Error('A labyrinth needs a start S and a goal G');

  const route: Point[] = [start];
  points.slice(1).forEach((point, i) => {
    const from = points[i]!;
    const steps = Math.max(1, Math.ceil(Math.hypot(point.x - from.x, point.z - from.z) / ROUTE_STEP));
    for (let step = 1; step <= steps; step++) {
      const share = step / steps;
      route.push({ x: from.x + (point.x - from.x) * share, y: 0, z: from.z + (point.z - from.z) * share });
    }
  });

  return {
    boxes,
    spawn: { ...start, y: 1 },
    // Half sunk into a hole: the marble stays in sight, on the hole's red bottom.
    fallHeight: -0.1,
    target: goal,
    targetRadius: 0.8,
    route,
    showRoute: true,
    holes,
  };
}

/** Easy: three wide lanes, four holes. */
const EASY = [
  '############################',
  '#..........................#',
  '#.............O............#',
  '#..........................#',
  '#..........................#',
  '#...G..................4...#',
  '#..........................#',
  '#..........................#',
  '#..........................#',
  '####################.......#',
  '#..........................#',
  '#..........................#',
  '#..........................#',
  '#...2..................3...#',
  '#..........................#',
  '#..........................#',
  '#......O......O............#',
  '#..........................#',
  '#.......####################',
  '#..........................#',
  '#..........................#',
  '#..........................#',
  '#...1.................S....#',
  '#..........................#',
  '#..........................#',
  '#............O.............#',
  '#..........................#',
  '############################',
];

/** Medium: four narrow lanes up and down, eight holes at their edges. */
const MEDIUM = [
  '############################',
  '#......#............#......#',
  '#......#............#......#',
  '#..S...#..3......4..#..G...#',
  '#......#............#......#',
  '#......#....O.......#......#',
  '#......#............#......#',
  '#......#......#.....#......#',
  '#......#......#.....#....O.#',
  '#......#......#.....#......#',
  '#....O.#......#.....#......#',
  '#......#......#.....#......#',
  '#......#......#.....#......#',
  '#......#......#.....#......#',
  '#......#......#.....#......#',
  '#......#......#.....#......#',
  '#......#....O.#.....#......#',
  '#......#......#.....#......#',
  '#....O.#......#.....#....O.#',
  '#......#......#.....#......#',
  '#......#......#.....#......#',
  '#.............#............#',
  '#.............#............#',
  '#..1......2...#..5.....6...#',
  '#.............#............#',
  '#......O......#.....O......#',
  '#.............#............#',
  '############################',
];

/** Hard: the easy board's lanes, lined with sixteen holes on both sides of the route. */
const HARD = [
  '############################',
  '#..........................#',
  '#......O.......O...........#',
  '#..........................#',
  '#..........................#',
  '#...G..................4...#',
  '#..........................#',
  '#..........O.......O.......#',
  '#..........................#',
  '####################.....O.#',
  '#..........................#',
  '#.......O.....O.....O......#',
  '#..........................#',
  '#...2..................3...#',
  '#..........................#',
  '#..........................#',
  '#..........O.....O.........#',
  '#..........................#',
  '#.O.....####################',
  '#..........................#',
  '#.....O.....O.......O......#',
  '#..........................#',
  '#...1...................S..#',
  '#..........................#',
  '#..........................#',
  '#.......O.......O..........#',
  '#..........................#',
  '############################',
];

export const PARCOURS = parcours();
export const ARENA = arena();
export const LABYRINTHS: Record<Board, Level> = { easy: labyrinth(EASY), medium: labyrinth(MEDIUM), hard: labyrinth(HARD) };
