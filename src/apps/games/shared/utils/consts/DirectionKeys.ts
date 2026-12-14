import Phaser from 'phaser';
export const DirectionKeys ={
  Still : new Phaser.Math.Vector2(0, 0),
  Left : new Phaser.Math.Vector2(-250, 0),
  Up :  new Phaser.Math.Vector2(0, -250),
  Right : new Phaser.Math.Vector2(250, 0),
  Down : new Phaser.Math.Vector2(0, 250),
}
