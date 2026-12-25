import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d';

import type { GamePalette } from '@/game/palette';
import type { Box, Level, Point } from '@/apps/balancly/levels';
import type { PhysicsWorld } from '@/apps/balancly/physics';

/** Arrows on a ramp are this far apart. */
const ARROW_SPACING = 3.5;

/** An arrow lying flat in the xy plane, pointing to +y. */
function arrowGeometry(): THREE.ShapeGeometry {
  const shape = new THREE.Shape()
    .moveTo(0, 0.9)
    .lineTo(0.8, 0.1)
    .lineTo(0.3, 0.1)
    .lineTo(0.3, -0.9)
    .lineTo(-0.3, -0.9)
    .lineTo(-0.3, 0.1)
    .lineTo(-0.8, 0.1)
    .closePath();
  return new THREE.ShapeGeometry(shape);
}

/**
 * The scene and colliders of one level: floors and ramps in `surface`, walls in `block`, arrows on
 * ramps and the hovering target ring. Everything is removed again by `dispose()`.
 */
export class LevelScene {
  readonly level: Level;
  /** Everything solid, for the cameras and the shadow. */
  readonly bounds = new THREE.Box3();
  /** The ring's resting position (it hovers above it). */
  readonly ring = new THREE.Vector3();

  private scene: THREE.Scene;
  private physicsWorld: PhysicsWorld;
  private objects: THREE.Object3D[] = [];
  private colliders: RAPIER.Collider[] = [];
  private geometries: THREE.BufferGeometry[] = [];
  private surface = new THREE.MeshLambertMaterial();
  private block = new THREE.MeshLambertMaterial();
  private arrow = new THREE.MeshBasicMaterial();
  private target = new THREE.MeshStandardMaterial({ roughness: 0.3 });
  private ringMesh: THREE.Mesh;

  constructor(scene: THREE.Scene, physicsWorld: PhysicsWorld, level: Level, palette: GamePalette) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.level = level;
    for (const box of level.boxes) this.addBox(box);

    const ringGeometry = this.keep(new THREE.TorusGeometry(level.targetRadius, 0.08, 16, 96));
    this.ringMesh = new THREE.Mesh(ringGeometry, this.target);
    this.ringMesh.rotation.x = Math.PI / 2;
    this.ringMesh.castShadow = true;
    this.add(this.ringMesh);
    this.moveRing(level.target);
    this.applyPalette(palette);
  }

  moveRing(point: Point): void {
    this.ring.set(point.x, point.y, point.z);
    this.ringMesh.position.copy(this.ring);
  }

  applyPalette(palette: GamePalette): void {
    this.surface.color.set(palette.surface);
    this.block.color.set(palette.block);
    this.arrow.color.set(palette.block);
    this.target.color.set(palette.target);
  }

  /** The ring hovers and pulses gently so it is easy to spot. */
  update(elapsed: number): void {
    this.ringMesh.position.y = this.ring.y + 0.25 + Math.sin(elapsed * 2) * 0.1;
    this.ringMesh.scale.setScalar(1 + Math.sin(elapsed * 3) * 0.04);
  }

  dispose(): void {
    for (const object of this.objects) this.scene.remove(object);
    for (const collider of this.colliders) this.physicsWorld.world.removeCollider(collider, false);
    for (const geometry of this.geometries) geometry.dispose();
    for (const material of [this.surface, this.block, this.arrow, this.target]) material.dispose();
  }

  private addBox({ role, center, size, slope = 0 }: Box): void {
    const geometry = this.keep(new THREE.BoxGeometry(size.x, size.y, size.z));
    const mesh = new THREE.Mesh(geometry, role === 'wall' ? this.block : this.surface);
    mesh.position.set(center.x, center.y, center.z);
    mesh.rotation.x = slope;
    mesh.castShadow = role === 'wall';
    mesh.receiveShadow = true;
    if (role === 'ramp') this.addArrows(mesh, size);
    this.add(mesh);
    mesh.updateMatrixWorld();
    this.bounds.expandByObject(mesh);

    const { x, y, z, w } = mesh.quaternion;
    this.colliders.push(
      this.physicsWorld.createCollider(
        RAPIER.ColliderDesc.cuboid(size.x / 2, size.y / 2, size.z / 2)
          .setTranslation(center.x, center.y, center.z)
          .setRotation({ x, y, z, w })
          .setFriction(0.9)
      )
    );
  }

  /** Arrows pointing the way (local -z: uphill or, on a ramp down, downhill), lying just above the ramp's top face. */
  private addArrows(ramp: THREE.Mesh, size: Point): void {
    const geometry = this.keep(arrowGeometry());
    const count = Math.max(1, Math.floor(size.z / ARROW_SPACING));
    for (let i = 0; i < count; i++) {
      const arrow = new THREE.Mesh(geometry, this.arrow);
      // Lying flat, the shape's +y turns into -z.
      arrow.rotation.x = -Math.PI / 2;
      arrow.position.set(0, size.y / 2 + 0.01, ((count - 1) / 2 - i) * ARROW_SPACING);
      ramp.add(arrow);
    }
  }

  private add(object: THREE.Object3D): void {
    this.scene.add(object);
    this.objects.push(object);
  }

  private keep<T extends THREE.BufferGeometry>(geometry: T): T {
    this.geometries.push(geometry);
    return geometry;
  }
}
