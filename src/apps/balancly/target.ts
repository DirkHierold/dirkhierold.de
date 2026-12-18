import { gamePalette } from '@/game/palette';
import { Ball } from './ball';

export class Target extends Ball {
  constructor(x: number, y: number, radius: number = 18) {
    super({
      x,
      y,
      radius,
      color: gamePalette().target,
      velocity: { x: 0, y: 0 }
    });
  }

  /** A plain ball (no rotation markers) that carries the current score as a small number. */
  draw(ctx: CanvasRenderingContext2D, score: number = 0): void {
    super.draw(ctx);
    const label = String(score);
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.font = `600 ${label.length > 2 ? 12 : 15}px 'Inter Variable', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, this.position.x, this.position.y + 1);
    ctx.restore();
  }

  protected drawRotationMarkers(_ctx: CanvasRenderingContext2D): void {
    // Target has no rotation markers - just a plain ball
  }

  update(_deltaTime: number, _canvasWidth: number, _canvasHeight: number): void {
    // Target doesn't move or rotate
  }
}
