import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d';

import type { GamePalette } from '@/game/palette';
import type { Box, Level, Point } from '@/apps/balancly/levels';
import type { PhysicsWorld } from '@/apps/balancly/physics';
import { HOLE_RADIUS } from '@/apps/balancly/rules';

/** Arrows on a ramp are this far apart. */
const ARROW_SPACING = 3.5;
/** The red rim around a hole. */
const RIM_WIDTH = 0.1;
/** The red bottom of a hole lies this far below the floor's top: just inside the slab, so it never shows below it. */
const HOLE_BOTTOM = 0.48;
/** Dashes of a drawn route: one per route point, this long and wide. */
const DASH = { length: 0.25, width: 0.08 };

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
 * ramps, holes with a `hazard` rim, a drawn route and the hovering target ring. Everything is removed
 * again by `dispose()`.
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
  private hazard = new THREE.MeshLambertMaterial();
  private target = new THREE.MeshStandardMaterial({ roughness: 0.3 });
  private ringMesh: THREE.Mesh;

  constructor(scene: THREE.Scene, physicsWorld: PhysicsWorld, level: Level, palette: GamePalette) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.level = level;
    for (const box of level.boxes) this.addBox(box);
    if (level.showRoute && level.route) this.addRoute(level.route);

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
    this.hazard.color.set(palette.hazard);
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
    for (const material of [this.surface, this.block, this.arrow, this.hazard, this.target]) material.dispose();
  }

  private addBox(box: Box): void {
    const holes = box.role === 'floor' ? (this.level.holes ?? []).filter((hole) => inside(hole, box)) : [];
    if (holes.length) this.addHoledFloor(box, holes);
    else this.addSolidBox(box);
  }

  private addSolidBox({ role, center, size, slope = 0 }: Box): void {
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

  /**
   * A flat floor with round holes the marble really drops through: its collider is the mesh itself.
   * A red rim marks each hole, and a red disc below it is the hole's bottom.
   */
  private addHoledFloor({ center, size }: Box, holes: Point[]): void {
    const shape = new THREE.Shape();
    shape.moveTo(-size.x / 2, -size.z / 2);
    shape.lineTo(size.x / 2, -size.z / 2);
    shape.lineTo(size.x / 2, size.z / 2);
    shape.lineTo(-size.x / 2, size.z / 2);
    shape.closePath();
    // The shape lies in x / -z: rotated flat below, its y turns into -z.
    for (const hole of holes) shape.holes.push(new THREE.Path().absarc(hole.x - center.x, center.z - hole.z, HOLE_RADIUS, 0, Math.PI * 2, true));
    const geometry = this.keep(new THREE.ExtrudeGeometry(shape, { depth: size.y, bevelEnabled: false, curveSegments: 32 }));
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(center.x, center.y - size.y / 2, center.z);
    const mesh = new THREE.Mesh(geometry, this.surface);
    mesh.receiveShadow = true;
    this.add(mesh);
    this.bounds.expandByObject(mesh);

    const positions = geometry.getAttribute('position');
    const vertices = new Float32Array(positions.array);
    const indices = Uint32Array.from({ length: positions.count }, (_, i) => i);
    this.colliders.push(
      this.physicsWorld.createCollider(
        RAPIER.ColliderDesc.trimesh(vertices, indices, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(0.9)
      )
    );

    const top = center.y + size.y / 2;
    const rim = this.keep(new THREE.RingGeometry(HOLE_RADIUS, HOLE_RADIUS + RIM_WIDTH, 48));
    const bottom = this.keep(new THREE.CircleGeometry(HOLE_RADIUS, 48));
    for (const hole of holes) {
      for (const [geometry, y] of [[rim, top + 0.005], [bottom, top - HOLE_BOTTOM]] as const) {
        const mesh = new THREE.Mesh(geometry, this.hazard);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(hole.x, y, hole.z);
        this.add(mesh);
      }
    }
  }

  /** The route as a dashed line on the floor, one dash per route point, along the way it runs. */
  private addRoute(route: Point[]): void {
    const steps = route
      .slice(1)
      .map((point, i) => ({ from: route[i]!, point }))
      .filter(({ from, point }) => point.x !== from.x || point.z !== from.z);
    const geometry = this.keep(new THREE.PlaneGeometry(DASH.width, DASH.length));
    geometry.rotateX(-Math.PI / 2);
    const mesh = new THREE.InstancedMesh(geometry, this.arrow, steps.length);
    const matrix = new THREE.Matrix4();
    const rotation = new THREE.Matrix4();
    steps.forEach(({ from, point }, i) => {
      rotation.makeRotationY(Math.atan2(point.x - from.x, point.z - from.z));
      mesh.setMatrixAt(i, matrix.makeTranslation(point.x, point.y + 0.005, point.z).multiply(rotation));
    });
    this.add(mesh);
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

/** True if a point lies within the footprint of a flat box. */
function inside(point: Point, { center, size }: Box): boolean {
  return Math.abs(point.x - center.x) < size.x / 2 && Math.abs(point.z - center.z) < size.z / 2;
}
