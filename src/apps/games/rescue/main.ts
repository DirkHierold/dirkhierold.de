import Phaser from "phaser";
import MainMenuScene from "./scenes/MainMenuScene";
import Preloader from "./scenes/PreloaderScene";
import GameScene from "./scenes/GameScene";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.CANVAS,
  backgroundColor: '#87CEEB',
  width: 1280,
  height: 1920,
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

  scene: [Preloader, GameScene, MainMenuScene],
};

/** Starts the game inside the given element; the caller destroys it with game.destroy(true). */
export function createGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({ ...config, parent, scale: { ...config.scale, parent } });
}
