import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d';

import type { Point } from '@/apps/balancly/levels';
import type { PhysicsWorld } from '@/apps/balancly/physics';
import { BALL_RADIUS } from '@/apps/balancly/rules';

/** Top speed in m/s (about a field width per second): faster, the marble would take off at the top of a ramp. */
const MAX_SPEED = 10;

/** Dots on the ball's surface (longitude, latitude in degrees) that show it rolling. */
const DOTS = [
  [0, 35], [90, 35], [180, 35], [270, 35],
  [45, -35], [135, -35], [225, -35], [315, -35],
];

/** The material of all balls: soft highlights from the environment; colours come from `paintBall`. */
export function ballMaterial(environment: THREE.Texture): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ roughness: 0.35, envMap: environment, envMapIntensity: 0.6 });
}

/** Paints `material` in `color` with rolling dots in `dotColor` (equirectangular texture for a sphere). */
export function paintBall(material: THREE.MeshStandardMaterial, color: string, dotColor: string): void {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = dotColor;
  for (const [longitude, latitude] of DOTS) {
    const x = (longitude / 360) * canvas.width;
    const y = ((90 - latitude) / 180) * canvas.height;
    // Wider than high: the texture is stretched around the equator.
    ctx.beginPath();
    ctx.ellipse(x, y, 9 / Math.cos((latitude * Math.PI) / 180), 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  material.map?.dispose();
  material.map = new THREE.CanvasTexture(canvas);
  material.map.colorSpace = THREE.SRGBColorSpace;
  material.needsUpdate = true;
}

export function ballGeometry(): THREE.SphereGeometry {
  return new THREE.SphereGeometry(BALL_RADIUS, 32, 16);
}

/** The player's ball: a Rapier body rolled by tilted gravity, mirrored by a mesh. */
export class Marble {
  private scene: THREE.Scene;
  private physicsWorld: PhysicsWorld;
  private mesh: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>;
  private rigidBody: RAPIER.RigidBody;
  private groundRay: RAPIER.Ray;

  constructor(scene: THREE.Scene, physicsWorld: PhysicsWorld, environment: THREE.Texture) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;

    this.mesh = new THREE.Mesh(ballGeometry(), ballMaterial(environment));
    this.mesh.castShadow = true;
    scene.add(this.mesh);

    this.rigidBody = physicsWorld.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setLinearDamping(0.4)
        .setAngularDamping(0.4)
        .setCcdEnabled(true)
        // Tilt only changes world gravity, which does not wake a sleeping body:
        // a marble at rest (corner, after restart) would otherwise ignore all input.
        .setCanSleep(false)
    );
    physicsWorld.createCollider(
      RAPIER.ColliderDesc.ball(BALL_RADIUS).setRestitution(0.3).setFriction(0.7).setDensity(1.0),
      this.rigidBody
    );
    this.groundRay = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  }

  /** Keep the speed limit and sync the visual mesh with the physics body. */
  update(): void {
    const velocity = this.rigidBody.linvel();
    const speed = Math.hypot(velocity.x, velocity.y, velocity.z);
    if (speed > MAX_SPEED) {
      const scale = MAX_SPEED / speed;
      this.rigidBody.setLinvel({ x: velocity.x * scale, y: velocity.y * scale, z: velocity.z * scale }, true);
    }
    const position = this.rigidBody.translation();
    this.mesh.position.set(position.x, position.y, position.z);
    const rotation = this.rigidBody.rotation();
    this.mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
  }

  paint(color: string, dotColor: string): void {
    paintBall(this.mesh.material, color, dotColor);
  }

  getPosition(): THREE.Vector3 {
    const position = this.rigidBody.translation();
    return new THREE.Vector3(position.x, position.y, position.z);
  }

  /** Current speed in m/s. */
  getSpeed(): number {
    const { x, y, z } = this.rigidBody.linvel();
    return Math.hypot(x, y, z);
  }

  /** True while the marble touches (or nearly touches) a surface below it. */
  isGrounded(): boolean {
    this.groundRay.origin = this.rigidBody.translation();
    const hit = this.physicsWorld.world.castRay(
      this.groundRay,
      BALL_RADIUS + 0.08,
      true,
      undefined,
      undefined,
      undefined,
      this.rigidBody
    );
    return hit !== null;
  }

  /** Caught by a hole: straight down through its middle, all sideways motion gone. */
  dropInto(hole: Point): void {
    const { y } = this.rigidBody.translation();
    this.rigidBody.setTranslation({ x: hole.x, y, z: hole.z }, true);
    this.rigidBody.setLinvel({ x: 0, y: Math.min(0, this.rigidBody.linvel().y), z: 0 }, true);
    this.rigidBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }

  reset(position: Point): void {
    this.rigidBody.setTranslation(position, true);
    this.rigidBody.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    this.rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.rigidBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.update();
  }

  dispose(): void {
    this.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh.material.map?.dispose();
    this.mesh.material.dispose();
  }
}
