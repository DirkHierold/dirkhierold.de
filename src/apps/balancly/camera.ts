import * as THREE from 'three';

export type View = '2d' | '3d';
export const VIEWS: readonly View[] = ['2d', '3d'];

/** Space around the level in the 2D view, in metres. */
const MARGIN = 1;
/** Height of the 2D camera above the highest point of the level (below the fog's start). */
const TOP_DOWN_HEIGHT = 15;

/**
 * The only thing the view switch changes: 3D follows the marble from behind and above,
 * 2D looks straight down on the whole level (the top of the screen is -z, like "away" in 3D).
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
  }

  update(target: THREE.Vector3, deltaTime: number): void {
    const alpha = 1 - Math.exp(-this.smoothness * deltaTime);
    this.currentPosition.lerp(this.desired.copy(target).add(this.offset), alpha);
    this.currentLookAt.lerp(this.desired.copy(target).add(this.lookAtOffset), alpha);
    this.applyFollow();
  }

  private applyFollow(): void {
    this.perspective.position.copy(this.currentPosition);
    this.perspective.lookAt(this.currentLookAt);
  }

  private fitTopDown(): void {
    if (this.bounds.isEmpty()) return;
    const center = this.bounds.getCenter(new THREE.Vector3());
    const size = this.bounds.getSize(new THREE.Vector3());
    const halfHeight = Math.max(size.z / 2, size.x / 2 / this.aspect) + MARGIN;
    const halfWidth = halfHeight * this.aspect;
    Object.assign(this.topDown, { left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight });
    this.topDown.near = 0.1;
    this.topDown.far = TOP_DOWN_HEIGHT + size.y + 10;
    this.topDown.position.set(center.x, this.bounds.max.y + TOP_DOWN_HEIGHT, center.z);
    this.topDown.lookAt(center.x, this.bounds.min.y, center.z);
    this.topDown.updateProjectionMatrix();
  }
}
