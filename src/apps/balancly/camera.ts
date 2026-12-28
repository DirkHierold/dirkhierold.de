import * as THREE from 'three';

export type View = '2d' | '3d';
export const VIEWS: readonly View[] = ['2d', '3d'];

/** Space around the level in the 2D view, in metres. */
const MARGIN = 1;
/** Height of the 2D camera above the highest point of the level (below the fog's start). */
const TOP_DOWN_HEIGHT = 15;
/** The 2D view shows at most this much of the level (half its height, metres); longer levels scroll with the marble. */
const MAX_TOP_DOWN_HALF_HEIGHT = 16;
/** A scrolling 2D view shows this much more ahead of the marble (-z) than behind it. */
const TOP_DOWN_LOOK_AHEAD = 4;

/**
 * The only thing the view switch changes: 3D follows the marble from behind and above,
 * 2D looks straight down on the whole level, or on the part around the marble if the level is too big
 * (the top of the screen is -z, like "away" in 3D).
 */
export class CameraRig {
  view: View;
  private perspective = new THREE.PerspectiveCamera(70, 1, 0.1, 500);
  private topDown = new THREE.OrthographicCamera();
  private bounds = new THREE.Box3();
  private aspect = 1;
  private offset = new THREE.Vector3(0, 8, 12);
  private lookAtOffset = new THREE.Vector3(0, 0, -3);
  private currentPosition = new THREE.Vector3();
  private currentLookAt = new THREE.Vector3();
  private desired = new THREE.Vector3();
  private smoothness = 5;
  /** Half the size of the 2D view and its centre on the floor plane (x, z). */
  private topDownHalf = new THREE.Vector2();
  private topDownCenter = new THREE.Vector2();
  private topDownDesired = new THREE.Vector2();

  constructor(view: View) {
    this.view = view;
    this.topDown.up.set(0, 0, -1);
  }

  get camera(): THREE.Camera {
    return this.view === '2d' ? this.topDown : this.perspective;
  }

  /** The level the 2D view shows in full. */
  frame(bounds: THREE.Box3): void {
    this.bounds.copy(bounds);
    this.fitTopDown();
  }

  resize(width: number, height: number): void {
    this.aspect = width / height;
    this.perspective.aspect = this.aspect;
    this.perspective.updateProjectionMatrix();
    this.fitTopDown();
  }

  /** Jump straight to the target without easing (start / restart). */
  snapTo(target: THREE.Vector3): void {
    this.currentPosition.copy(target).add(this.offset);
    this.currentLookAt.copy(target).add(this.lookAtOffset);
    this.applyFollow();
    this.topDownCenter.copy(this.topDownTarget(target));
    this.applyTopDown();
  }

  update(target: THREE.Vector3, deltaTime: number): void {
    const alpha = 1 - Math.exp(-this.smoothness * deltaTime);
    this.currentPosition.lerp(this.desired.copy(target).add(this.offset), alpha);
    this.currentLookAt.lerp(this.desired.copy(target).add(this.lookAtOffset), alpha);
    this.applyFollow();
    this.topDownCenter.lerp(this.topDownTarget(target), alpha);
    this.applyTopDown();
  }

  private applyFollow(): void {
    this.perspective.position.copy(this.currentPosition);
    this.perspective.lookAt(this.currentLookAt);
  }

  private fitTopDown(): void {
    if (this.bounds.isEmpty()) return;
    const size = this.bounds.getSize(new THREE.Vector3());
    // The margin goes around the level on all sides, also where its width decides the view's size.
    const halfHeight = Math.min(Math.max(size.z / 2 + MARGIN, (size.x / 2 + MARGIN) / this.aspect), MAX_TOP_DOWN_HALF_HEIGHT);
    this.topDownHalf.set(halfHeight * this.aspect, halfHeight);
    const { x, y } = this.topDownHalf;
    Object.assign(this.topDown, { left: -x, right: x, top: y, bottom: -y });
    this.topDown.near = 0.1;
    this.topDown.far = TOP_DOWN_HEIGHT + size.y + 10;
    this.topDown.updateProjectionMatrix();
    this.topDownCenter.copy(this.topDownTarget(this.bounds.getCenter(new THREE.Vector3())));
    this.applyTopDown();
  }

  /** Where the 2D view wants its centre: on the marble (a little ahead), but never past the level's edges. */
  private topDownTarget(marble: THREE.Vector3): THREE.Vector2 {
    const { min, max } = this.bounds;
    const axis = (wanted: number, low: number, high: number, half: number) =>
      high - low + 2 * MARGIN <= 2 * half ? (low + high) / 2 : THREE.MathUtils.clamp(wanted, low - MARGIN + half, high + MARGIN - half);
    return this.topDownDesired.set(
      axis(marble.x, min.x, max.x, this.topDownHalf.x),
      axis(marble.z - TOP_DOWN_LOOK_AHEAD, min.z, max.z, this.topDownHalf.y)
    );
  }

  private applyTopDown(): void {
    const { x, y: z } = this.topDownCenter;
    this.topDown.position.set(x, this.bounds.max.y + TOP_DOWN_HEIGHT, z);
    this.topDown.lookAt(x, this.bounds.min.y, z);
  }
}
