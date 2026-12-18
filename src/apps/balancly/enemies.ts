import * as THREE from 'three';

import { moveBouncing, type Rect } from '@/game/math';
import type { GamePalette } from '@/game/palette';
import type { Point } from '@/apps/balancly/levels';
import { ballGeometry, ballMaterial, paintBall } from '@/apps/balancly/marble';
import { BALL_RADIUS, newEnemy, type Roller } from '@/apps/balancly/rules';

const UP = new THREE.Vector3(0, 1, 0);

/** The arena's red balls: they roll straight and bounce off the walls; tilting does not move them. */
export class Enemies {
  private scene: THREE.Scene;
  private geometry = ballGeometry();
  private material: THREE.MeshStandardMaterial;
  private rollers: { roller: Roller; mesh: THREE.Mesh }[] = [];
  private axis = new THREE.Vector3();

  constructor(scene: THREE.Scene, environment: THREE.Texture) {
    this.scene = scene;
    this.material = ballMaterial(environment);
  }

  get all(): Roller[] {
    return this.rollers.map(({ roller }) => roller);
  }

  spawn(field: Rect & { floorY: number }, marble: Point): void {
    const roller = newEnemy(field, marble);
    const mesh = new THREE.Mesh(this.geometry, this.material);
    mesh.castShadow = true;
    mesh.position.set(roller.x, field.floorY + BALL_RADIUS, roller.y);
    this.scene.add(mesh);
    this.rollers.push({ roller, mesh });
  }

  update(field: Rect, deltaTime: number): void {
    for (const { roller, mesh } of this.rollers) {
      moveBouncing(roller, field, deltaTime);
      // Roll: turn around the horizontal axis across the direction of travel by distance / radius.
      this.axis.set(roller.vx, 0, roller.vy).cross(UP).negate().normalize();
      mesh.rotateOnWorldAxis(this.axis, (Math.hypot(roller.vx, roller.vy) * deltaTime) / BALL_RADIUS);
      mesh.position.x = roller.x;
      mesh.position.z = roller.y;
    }
  }

  clear(): void {
    for (const { mesh } of this.rollers) this.scene.remove(mesh);
    this.rollers = [];
  }

  applyPalette(palette: GamePalette): void {
    paintBall(this.material, palette.enemy, palette.face);
  }

  dispose(): void {
    this.clear();
    this.geometry.dispose();
    this.material.map?.dispose();
    this.material.dispose();
  }
}
