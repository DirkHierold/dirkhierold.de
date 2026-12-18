import { gamePalette } from '@/game/palette';
import { Ball } from './ball';
import { randomRange } from '@/game/math';

export class Enemy extends Ball {
  constructor(x: number, y: number, radius: number = 18) {
    // Random velocity for each enemy
    const speed = randomRange(30, 80);
    const angle = randomRange(0, Math.PI * 2);
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;

    super({
      x,
      y,
      radius,
      color: gamePalette().enemy,
      velocity: { x: vx, y: vy }
    });
  }

  draw(ctx: CanvasRenderingContext2D): void {
    // Draw the base ball with rotation dots
    super.draw(ctx);
  }
}
