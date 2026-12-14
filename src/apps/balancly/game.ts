import { DeviceOrientationController } from './device-orientation';
import { Enemy } from './enemy';
import { Player } from './player';
import { Target } from './target';
import { circleCollision, randomInt } from './utils';
import { storageKey } from '@/lib/storage';

export type Scores = { score: number; highscore: number; alltime: number };

type GameEvents = {
  onScores: (scores: Scores) => void;
  onGameOver: () => void;
};

/** The playing field keeps a 600×800 aspect ratio inside its container. */
const FIELD_WIDTH = 600;
const FIELD_HEIGHT = 800;
const FIELD_PADDING = 20;
const SPAWN_MARGIN = 64;
const KEY_ACCELERATION = 800;

const HIGHSCORE_KEY = storageKey('balancly', 'highscore');
const ALLTIME_KEY = storageKey('balancly', 'alltime');

const KEYS_LEFT = new Set(['ArrowLeft', 'a', 'A']);
const KEYS_RIGHT = new Set(['ArrowRight', 'd', 'D']);
const KEYS_UP = new Set(['ArrowUp', 'w', 'W']);
const KEYS_DOWN = new Set(['ArrowDown', 's', 'S']);

/**
 * Tilt (or WASD) the yellow ball to collect targets; every target spawns another red enemy.
 * Owns no DOM besides its canvas: scores and game over are reported through callbacks.
 */
export class Game {
  private canvas: HTMLCanvasElement;
  private container: HTMLElement;
  private ctx: CanvasRenderingContext2D;
  private events: GameEvents;
  private player: Player;
  private target: Target;
  private enemies: Enemy[] = [];
  private orientation = new DeviceOrientationController(5);
  private pressedKeys = new Set<string>();
  private resizeObserver: ResizeObserver;
  private running = false;
  private gameOver = false;
  private score = 0;
  private highscore: number;
  private alltime: number;
  private lastTime = 0;
  private frameId = 0;
  private wakeLock: WakeLockSentinel | null = null;

  constructor(canvas: HTMLCanvasElement, container: HTMLElement, events: GameEvents) {
    this.canvas = canvas;
    this.container = container;
    this.events = events;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not get 2D context');
    this.ctx = context;

    this.highscore = parseInt(localStorage.getItem(HIGHSCORE_KEY) ?? '0', 10);
    this.alltime = parseInt(localStorage.getItem(ALLTIME_KEY) ?? '0', 10);

    this.resizeCanvas();
    this.player = new Player(this.canvas.width / 2, this.canvas.height / 2);
    this.target = this.createTarget();

    this.resizeObserver = new ResizeObserver(this.resizeCanvas);
    this.resizeObserver.observe(container);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.emitScores();
    this.draw();
  }

  /** Starts the first run. Call from a tap handler: it asks for motion permission on iOS. */
  async start(): Promise<void> {
    // Orientation permission first: iOS allows only one permission dialog per tap.
    await this.orientation.requestPermission();
    void this.requestWakeLock();
    this.running = true;
    this.lastTime = 0;
    this.frameId = requestAnimationFrame(this.gameLoop);
  }

  restart(): void {
    this.gameOver = false;
    this.score = 0;
    this.enemies = [];
    this.player = new Player(this.canvas.width / 2, this.canvas.height / 2);
    this.target = this.createTarget();
    this.emitScores();
  }

  dispose(): void {
    this.running = false;
    cancelAnimationFrame(this.frameId);
    this.resizeObserver.disconnect();
    this.orientation.stop();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    void this.wakeLock?.release();
    this.wakeLock = null;
  }

  private resizeCanvas = (): void => {
    const width = this.container.clientWidth - FIELD_PADDING;
    const height = this.container.clientHeight - FIELD_PADDING;
    if (width <= 0 || height <= 0) return;
    const aspect = FIELD_WIDTH / FIELD_HEIGHT;
    if (width / height > aspect) {
      this.canvas.height = Math.min(FIELD_HEIGHT, height);
      this.canvas.width = this.canvas.height * aspect;
    } else {
      this.canvas.width = Math.min(FIELD_WIDTH, width);
      this.canvas.height = this.canvas.width / aspect;
    }
    // Resizing clears the canvas; redraw so the field never goes blank.
    if (this.player) this.draw();
  };

  private onKeyDown = (event: KeyboardEvent): void => {
    this.pressedKeys.add(event.key);
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    this.pressedKeys.delete(event.key);
  };

  private onVisibilityChange = (): void => {
    if (!document.hidden && this.wakeLock?.released) void this.requestWakeLock();
  };

  private async requestWakeLock(): Promise<void> {
    if (!('wakeLock' in navigator)) return;
    try {
      this.wakeLock = await navigator.wakeLock.request('screen');
    } catch (error) {
      console.warn('Could not acquire wake lock:', error);
    }
  }

  private keyboardAcceleration(): { x: number; y: number } {
    const pressed = (keys: Set<string>) => [...keys].some((key) => this.pressedKeys.has(key));
    let x = 0;
    let y = 0;
    if (pressed(KEYS_LEFT)) x -= KEY_ACCELERATION;
    if (pressed(KEYS_RIGHT)) x += KEY_ACCELERATION;
    if (pressed(KEYS_UP)) y -= KEY_ACCELERATION;
    if (pressed(KEYS_DOWN)) y += KEY_ACCELERATION;
    return { x, y };
  }

  private createTarget(): Target {
    const x = randomInt(SPAWN_MARGIN, this.canvas.width - SPAWN_MARGIN);
    const y = randomInt(SPAWN_MARGIN, this.canvas.height - SPAWN_MARGIN);
    return new Target(x, y);
  }

  private spawnEnemy(): void {
    let x: number;
    let y: number;
    // Never spawn on top of the player.
    do {
      x = randomInt(SPAWN_MARGIN, this.canvas.width - SPAWN_MARGIN);
      y = randomInt(SPAWN_MARGIN, this.canvas.height - SPAWN_MARGIN);
    } while (Math.abs(x - this.player.position.x) < 100 && Math.abs(y - this.player.position.y) < 100);
    this.enemies.push(new Enemy(x, y));
  }

  private handleTargetReached(): void {
    this.score++;
    this.alltime++;
    localStorage.setItem(ALLTIME_KEY, String(this.alltime));
    if (this.score > this.highscore) {
      this.highscore = this.score;
      localStorage.setItem(HIGHSCORE_KEY, String(this.highscore));
    }
    this.emitScores();
    this.target = this.createTarget();
    this.spawnEnemy();
  }

  private emitScores(): void {
    this.events.onScores({ score: this.score, highscore: this.highscore, alltime: this.alltime });
  }

  private update(deltaTime: number): void {
    if (this.gameOver) return;

    // Keyboard wins while keys are pressed; otherwise use the device tilt.
    let acceleration = this.keyboardAcceleration();
    if (acceleration.x === 0 && acceleration.y === 0 && this.orientation.isPermissionGranted()) {
      acceleration = this.orientation.getAcceleration();
    }

    const { width, height } = this.canvas;
    this.player.accelerate(acceleration.x, acceleration.y, deltaTime);
    this.player.update(deltaTime, width, height);
    this.target.update(deltaTime, width, height);
    for (const enemy of this.enemies) enemy.update(deltaTime, width, height);

    if (circleCollision(this.player.position, this.player.radius, this.target.position, this.target.radius)) {
      this.handleTargetReached();
    }

    const hit = this.enemies.some((enemy) =>
      circleCollision(this.player.position, this.player.radius, enemy.position, enemy.radius)
    );
    if (hit) {
      this.gameOver = true;
      this.events.onGameOver();
    }
  }

  private draw(): void {
    // Transparent canvas: the background comes from the theme.
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.target.draw(this.ctx);
    for (const enemy of this.enemies) enemy.draw(this.ctx);
    this.player.draw(this.ctx);
  }

  private gameLoop = (time: number): void => {
    if (!this.running) return;
    if (this.lastTime === 0) this.lastTime = time;
    const deltaTime = Math.min((time - this.lastTime) / 1000, 0.1);
    this.lastTime = time;

    this.update(deltaTime);
    this.draw();
    this.frameId = requestAnimationFrame(this.gameLoop);
  };
}
