import Phaser from "phaser";
import GameScene from "./scenes/GameScene";

const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.CANVAS,
    width: 600,
    height: 800,
    //green background
    backgroundColor: "#008000",
    dom: {
        createContainer: true,
    },
    physics: {
        default: "arcade",
        arcade: {
            debug: false,
        },
    },
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [GameScene],
};

/** Starts the game inside the given element; the caller destroys it with game.destroy(true). */
export function createGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({ ...config, parent, scale: { ...config.scale, parent } });
}
