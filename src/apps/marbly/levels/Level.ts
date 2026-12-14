import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import type { ScenePalette } from '../scene/palette';

type SurfaceRole = 'platform' | 'wall';

const SLAB = 0.5;
const WALL_HEIGHT = 1.5;
const WALL_THICKNESS = 1;

/**
 * Demo level: start platform → ramp up (away from the camera, -z) → raised goal platform.
 * Walls only on the far/outer sides, so the open edges can be rolled off (game over).
 */
export class Level {
  readonly spawnPosition = new THREE.Vector3(0, 2, 2);
  /** Below this height the marble has fallen off the level. */
  readonly fallHeight = -8;

  private scene: THREE.Scene;
  private physicsWorld: PhysicsWorld;
  private objects: THREE.Object3D[] = [];
  private goalPosition = new THREE.Vector3();
  private goalRadius = 1.5;
  private goalRing: THREE.Mesh | null = null;
  /** Shared materials: one glass per role, one edge line and one shadow catcher for all bodies. */
  private glass: Record<SurfaceRole, THREE.MeshPhysicalMaterial> = {
    platform: createGlassMaterial(),
    wall: createGlassMaterial(),
  };
  private edgeMaterial = new THREE.LineBasicMaterial({ transparent: true, depthWrite: false });
  private shadowMaterial = new THREE.ShadowMaterial({ depthWrite: false });
  private goalMaterial = new THREE.MeshPhysicalMaterial({ roughness: 0.1, clearcoat: 1 });

  constructor(scene: THREE.Scene, physicsWorld: PhysicsWorld) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.build();
  }

  private build(): void {
    // Start platform: 10×10, top surface at y = 0.
    const startSize = 10;
    const startTop = 0;
    this.createBox(new THREE.Vector3(0, startTop - SLAB / 2, 0), startSize, SLAB, startSize, 'platform');
    // Back wall only (behind the spawn); the front edge leads onto the ramp.
    this.createWall(0, startTop, startSize / 2 + WALL_THICKNESS / 2, startSize + 2 * WALL_THICKNESS, WALL_THICKNESS);
    this.createWall(-(startSize / 2 + WALL_THICKNESS / 2), startTop, 0, WALL_THICKNESS, startSize);
    this.createWall(startSize / 2 + WALL_THICKNESS / 2, startTop, 0, WALL_THICKNESS, startSize);

    // Ramp rising towards -z. Its top surface starts slightly inside the start platform so there is no seam.
    const rampWidth = 6;
    const rampLength = 12;
    const rampAngle = THREE.MathUtils.degToRad(15);
    const rampStart = new THREE.Vector3(0, startTop, -startSize / 2 + 0.3);
    const rampEnd = new THREE.Vector3(
      0,
      startTop + Math.sin(rampAngle) * rampLength,
      rampStart.z - Math.cos(rampAngle) * rampLength
    );
    const rampRotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), rampAngle);
    const rampNormal = new THREE.Vector3(0, 1, 0).applyQuaternion(rampRotation);
    const rampCenter = rampStart.clone().add(rampEnd).multiplyScalar(0.5).addScaledVector(rampNormal, -SLAB / 2);
    this.createBox(rampCenter, rampWidth, SLAB, rampLength, 'platform', rampRotation);

    // Goal platform: flush with the top of the ramp.
    const goalSize = 8;
    const goalTop = rampEnd.y;
    const goalCenterZ = rampEnd.z - goalSize / 2;
    this.createBox(new THREE.Vector3(0, goalTop - SLAB / 2, goalCenterZ), goalSize, SLAB, goalSize, 'platform');
    this.createWall(0, goalTop, goalCenterZ - goalSize / 2 - WALL_THICKNESS / 2, goalSize + 2 * WALL_THICKNESS, WALL_THICKNESS);
    this.createWall(-(goalSize / 2 + WALL_THICKNESS / 2), goalTop, goalCenterZ, WALL_THICKNESS, goalSize);
    this.createWall(goalSize / 2 + WALL_THICKNESS / 2, goalTop, goalCenterZ, WALL_THICKNESS, goalSize);

    this.goalPosition.set(0, goalTop, goalCenterZ - 1);
    this.createGoalIndicator();
  }

  /** A wall standing on a surface at height `baseY`. */
  private createWall(x: number, baseY: number, z: number, width: number, depth: number): void {
    this.createBox(new THREE.Vector3(x, baseY + WALL_HEIGHT / 2 - SLAB / 2, z), width, WALL_HEIGHT + SLAB, depth, 'wall');
  }

  /** A clear glass body with visible edges; floors also catch the marble's shadow. */
  private createBox(
    position: THREE.Vector3,
    width: number,
    height: number,
    depth: number,
    role: SurfaceRole,
    rotation = new THREE.Quaternion()
  ): void {
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const body = new THREE.Mesh(geometry, this.glass[role]);
    // Drawn after the opaque marble, so it stays visible behind and through the glass.
    body.renderOrder = 1;
    body.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), this.edgeMaterial));
    if (role === 'platform') {
      const shadowCatcher = new THREE.Mesh(geometry, this.shadowMaterial);
      shadowCatcher.receiveShadow = true;
      shadowCatcher.renderOrder = 2;
      body.add(shadowCatcher);
    }
    body.position.copy(position);
    body.quaternion.copy(rotation);
    this.add(body);

    const colliderDesc = RAPIER.ColliderDesc.cuboid(width / 2, height / 2, depth / 2)
      .setTranslation(position.x, position.y, position.z)
      .setRotation({ x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w })
      .setFriction(0.9);
    this.physicsWorld.createCollider(colliderDesc);
  }

  /** A flat ring hovering over the goal, in the marble's colour. */
  private createGoalIndicator(): void {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(this.goalRadius, 0.07, 16, 96), this.goalMaterial);
    ring.rotation.x = Math.PI / 2;
    ring.position.copy(this.goalPosition);
    ring.castShadow = true;
    this.goalRing = ring;
    this.add(ring);
  }

  applyPalette(palette: ScenePalette): void {
    this.glass.platform.color.set(palette.glass);
    this.glass.platform.opacity = palette.floorOpacity;
    this.glass.wall.color.set(palette.glass);
    this.glass.wall.opacity = palette.wallOpacity;
    this.edgeMaterial.color.set(palette.edge);
    this.edgeMaterial.opacity = palette.edgeOpacity;
    this.shadowMaterial.opacity = palette.shadowOpacity;
    this.goalMaterial.color.set(palette.marble);
  }

  private add(object: THREE.Object3D): void {
    this.scene.add(object);
    this.objects.push(object);
  }

  /** The goal ring hovers and pulses gently so it is easy to spot. */
  update(elapsed: number): void {
    if (!this.goalRing) return;
    this.goalRing.position.y = this.goalPosition.y + 0.25 + Math.sin(elapsed * 2) * 0.1;
    this.goalRing.scale.setScalar(1 + Math.sin(elapsed * 3) * 0.04);
  }

  checkGoal(marblePosition: THREE.Vector3): boolean {
    const dx = marblePosition.x - this.goalPosition.x;
    const dz = marblePosition.z - this.goalPosition.z;
    const onTop = Math.abs(marblePosition.y - this.goalPosition.y) < 1.5;
    return onTop && Math.hypot(dx, dz) < this.goalRadius;
  }

  hasFallen(marblePosition: THREE.Vector3): boolean {
    return marblePosition.y < this.fallHeight;
  }

  dispose(): void {
    for (const object of this.objects) {
      this.scene.remove(object);
      object.traverse((child) => {
        if (child instanceof THREE.Mesh || child instanceof THREE.LineSegments) child.geometry.dispose();
      });
    }
    this.objects = [];
    for (const material of [
      this.glass.platform,
      this.glass.wall,
      this.edgeMaterial,
      this.shadowMaterial,
      this.goalMaterial,
    ]) {
      material.dispose();
    }
  }
}

function createGlassMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    roughness: 0.05,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
}
