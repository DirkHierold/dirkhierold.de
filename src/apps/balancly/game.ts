import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { GameLoop } from '@/game/loop';
import { gamePalette, onThemeChange } from '@/game/palette';
import { storageKey } from '@/lib/storage';
import { CameraRig, type View } from '@/apps/balancly/camera';
import { GyroControls } from '@/apps/balancly/controls';
import { Enemies } from '@/apps/balancly/enemies';
import { LevelScene } from '@/apps/balancly/level';
import { LEVELS, type Mode } from '@/apps/balancly/levels';
import { Marble } from '@/apps/balancly/marble';
import { PhysicsWorld } from '@/apps/balancly/physics';
import { RollingSound } from '@/apps/balancly/rolling-sound';
import { judge, nextTarget } from '@/apps/balancly/rules';

export type GameStatus = 'ready' | 'playing' | 'won' | 'lost';
export type Scores = { score: number; best: number };

type GameEvents = {
  onStatus: (status: GameStatus) => void;
  onScores: (scores: Scores) => void;
};

/** Horizontal gravity at full tilt (m/s²). */
const TILT_FORCE = 15;
/**
 * Light (no colours: those come from the palette). Ambient plus sun add up to 1 on a floor seen from above,
 * so floors show exactly the palette's `surface`; sides facing away from the sun come out darker.
 */
const AMBIENT = 0.55 * Math.PI;
const SUN = 0.45 * Math.PI;
const SUN_DIRECTION = new THREE.Vector3(8, 25, 12).normalize();

const bestKey = (view: View) => storageKey('balancly', `best-${view}`);

/**
 * Tilt the yellow marble: collect rings in the arena while red balls multiply, or roll through the parcours
 * into the goal ring. One Three.js scene and one Rapier world for both; the view only switches the camera.
 */
export class Game {
  private container: HTMLElement;
  private events: GameEvents;
  private scene = new THREE.Scene();
  private renderer: THREE.WebGLRenderer;
  private environment: THREE.Texture;
  private background = new THREE.Color();
  private fog = new THREE.Fog(0xffffff, 25, 70);
  private sun = new THREE.DirectionalLight(0xffffff, SUN / SUN_DIRECTION.y);
  private physicsWorld = new PhysicsWorld();
  private rig: CameraRig;
  private level: LevelScene;
  private marble: Marble;
  private enemies: Enemies;
  private controls = new GyroControls();
  private sound = new RollingSound();
  private status: GameStatus = 'ready';
  private score = 0;
  private elapsed = 0;
  private wakeLock: WakeLockSentinel | null = null;
  private loop = new GameLoop((deltaTime) => this.frame(deltaTime));
  private resizeObserver: ResizeObserver;
  private stopThemeListener: () => void;

  constructor(container: HTMLElement, mode: Mode, view: View, events: GameEvents) {
    this.container = container;
    this.events = events;

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.style.display = 'block';
    container.appendChild(this.renderer.domElement);

    // Soft studio reflections give the balls their highlights.
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Distant geometry in 3D fades into the background colour.
    this.scene.background = this.background;
    this.scene.fog = this.fog;
    this.scene.add(new THREE.AmbientLight(0xffffff, AMBIENT));
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.scene.add(this.sun, this.sun.target);

    this.rig = new CameraRig(view);
    this.marble = new Marble(this.scene, this.physicsWorld, this.environment);
    this.enemies = new Enemies(this.scene, this.environment);
    this.level = this.buildLevel(mode);
    this.applyPalette();
    this.reset();

    this.resizeObserver = new ResizeObserver(this.onResize);
    this.resizeObserver.observe(container);
    this.onResize();
    this.stopThemeListener = onThemeChange(this.applyPalette);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.loop.start();
  }

  /** Shows another level; only between runs. */
  setMode(mode: Mode): void {
    if (this.level.level === LEVELS[mode]) return;
    this.level.dispose();
    this.level = this.buildLevel(mode);
    this.applyPalette();
    this.reset();
    this.setStatus('ready');
  }

  /** Switches between the top-down and the following camera; safe mid-game. */
  setView(view: View): void {
    this.rig.view = view;
    this.emitScores();
  }

  /**
   * Starts (or restarts) a run from the spawn point.
   * Call from a tap handler: it asks for gyroscope permission and unlocks audio on iOS.
   */
  async start(): Promise<void> {
    // Orientation permission first: iOS allows only one permission dialog per tap.
    await Promise.all([this.controls.requestPermission(), this.sound.unlock()]);
    this.controls.recalibrate();
    void this.requestWakeLock();
    this.reset();
    this.setStatus('playing');
  }

  dispose(): void {
    this.loop.stop();
    this.resizeObserver.disconnect();
    this.stopThemeListener();
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    void this.wakeLock?.release();
    this.wakeLock = null;
    this.controls.dispose();
    this.sound.dispose();
    this.level.dispose();
    this.enemies.dispose();
    this.marble.dispose();
    this.physicsWorld.dispose();
    this.environment.dispose();
    this.renderer.dispose();
    // Free the WebGL context right away: browsers cap live contexts, and the route can be revisited many times.
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }

  private buildLevel(mode: Mode): LevelScene {
    const level = new LevelScene(this.scene, this.physicsWorld, LEVELS[mode], gamePalette());
    this.rig.frame(level.bounds);
    // The sun's shadow covers the whole level.
    const center = level.bounds.getCenter(new THREE.Vector3());
    const radius = level.bounds.getBoundingSphere(new THREE.Sphere()).radius;
    this.sun.target.position.copy(center);
    this.sun.position.copy(center).addScaledVector(SUN_DIRECTION, radius * 2);
    Object.assign(this.sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, far: radius * 4 });
    this.sun.shadow.camera.updateProjectionMatrix();
    return level;
  }

  /** Marble back to the spawn point, a fresh ring, no enemies, score 0. */
  private reset(): void {
    const { level } = this.level;
    this.marble.reset(level.spawn);
    this.rig.snapTo(this.marble.getPosition());
    this.enemies.clear();
    this.level.moveRing(level.field ? nextTarget(level.field, level.spawn) : level.target);
    this.score = 0;
    this.emitScores();
  }

  private applyPalette = (): void => {
    const palette = gamePalette();
    this.background.set(palette.background);
    this.fog.color.set(palette.background);
    this.level.applyPalette(palette);
    this.marble.paint(palette.player, palette.face);
    this.enemies.applyPalette(palette);
  };

  private frame(deltaTime: number): void {
    this.elapsed += deltaTime;
    if (this.status === 'playing') this.play(deltaTime);
    this.level.update(this.elapsed);
    this.rig.update(this.marble.getPosition(), deltaTime);
    this.renderer.render(this.scene, this.rig.camera);
  }

  private play(deltaTime: number): void {
    const { level } = this.level;
    const tilt = this.controls.getTilt();
    this.physicsWorld.setGravity(tilt.x * TILT_FORCE, -9.81, tilt.z * TILT_FORCE);
    this.physicsWorld.step(deltaTime);
    this.marble.update();
    if (level.field) this.enemies.update(level.field, deltaTime);
    this.sound.update(this.marble.getSpeed(), this.marble.isGrounded());

    const position = this.marble.getPosition();
    const verdict = judge(level, position, this.level.ring, this.enemies.all);
    if (verdict === 'lost') this.setStatus('lost');
    else if (verdict === 'reached' && !level.field) this.setStatus('won');
    else if (verdict === 'reached' && level.field) {
      this.score++;
      this.emitScores();
      this.level.moveRing(nextTarget(level.field, position));
      this.enemies.spawn(level.field, position);
    }
  }

  /** Score of the run and the best of the current view; a new best is saved right away. */
  private emitScores(): void {
    const key = bestKey(this.rig.view);
    let best = parseInt(localStorage.getItem(key) ?? '0', 10);
    if (this.score > best) {
      best = this.score;
      localStorage.setItem(key, String(best));
    }
    this.events.onScores({ score: this.score, best });
  }

  private setStatus(status: GameStatus): void {
    if (this.status === status) return;
    this.status = status;
    if (status !== 'playing') this.sound.mute();
    this.events.onStatus(status);
  }

  private onResize = (): void => {
    const { clientWidth: width, clientHeight: height } = this.container;
    if (width === 0 || height === 0) return;
    this.rig.resize(width, height);
    this.renderer.setSize(width, height);
  };

  private onVisibilityChange = (): void => {
    if (!document.hidden && this.wakeLock?.released) void this.requestWakeLock();
  };

  private async requestWakeLock(): Promise<void> {
    if (!('wakeLock' in navigator) || (this.wakeLock && !this.wakeLock.released)) return;
    try {
      this.wakeLock = await navigator.wakeLock.request('screen');
    } catch (error) {
      console.warn('Could not acquire wake lock:', error);
    }
  }
}
